import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import managerApi from "../../api/managerApi";
import CreateShow from "./CreateShow";
import UpdateShow from "./UpdateShow";
import DeleteShow from "./DeleteShow";
import { Modal, Poster, StatusBadge, Toast } from "./ShowUi";
import { fetchMovies, fetchMyTheatreId, fetchScreens } from "./showService";
import {
    STATUSES,
    STATUS_LABEL,
    dateKey,
    formatTime12,
    getError,
    hhmm,
    movieName,
    normalizeShow,
    parseDate,
    priceLabel,
    screenName,
    toList,
    toOne,
} from "./ShowUtils";
import "./ManagerShows.css";

/* ---------------- helpers ---------------- */

const pad = (n) => String(n).padStart(2, "0");

// Date -> "YYYY-MM-DD" in local time
const keyOf = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// the tabs at the top of the list
const RANGES = [
    { key: "today", label: "Today" },
    { key: "tomorrow", label: "Tomorrow" },
    { key: "upcoming", label: "Upcoming" },
    { key: "past", label: "Past" },
    { key: "all", label: "All" },
];

// order of the sections in the "All" view
const SECTION_ORDER = ["today", "tomorrow", "upcoming", "past"];

const SECTION_LABEL = {
    today: "Today",
    tomorrow: "Tomorrow",
    upcoming: "Upcoming",
    past: "Past shows",
};

const EMPTY_TEXT = {
    today: ["No shows today", "Nothing is scheduled for today."],
    tomorrow: ["No shows tomorrow", "Nothing is scheduled for tomorrow."],
    upcoming: [
        "No upcoming shows",
        "There are no shows scheduled after tomorrow.",
    ],
    past: ["No past shows", "Finished shows will appear here."],
    all: ["No shows yet", "Schedule your first show to open bookings for a screen."],
};

const SORT_KEY = "ms-movie-sort";

/* Clock time -> minutes since midnight, so times are compared as NUMBERS.
   Comparing them as text puts "10:30" before "9:05" and mixes the order.
   Works for "9:05", "09:05", "09:05:00", "6:30 PM" and "2026-12-20 18:30:00". */
const parseMinutes = (value) => {
    if (value === null || value === undefined) return null;

    const match = String(value).match(
        /(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?/
    );

    if (!match) return null;

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = match[3] ? match[3].toLowerCase() : "";

    if (meridiem === "pm" && hours < 12) hours += 12;
    if (meridiem === "am" && hours === 12) hours = 0;

    return hours * 60 + minutes;
};

const minutesOf = (value) => {
    const direct = parseMinutes(value);

    if (direct !== null) return direct;

    const viaHhmm = parseMinutes(hhmm(value));

    return viaHhmm !== null ? viaHhmm : 0;
};

/* Groups the shows of ONE day by movie.
   - the times of a movie are always in time order, all together
   - sortBy "time":  the movie that starts earliest comes first
   - sortBy "alpha": movies A to Z */
const groupByMovie = (items, sortBy) => {
    const map = new Map();

    items.forEach((s) => {
        const id = String(s.movie_id);

        if (!map.has(id)) {
            map.set(id, {
                id,
                title: movieName(s),
                poster: s.movie_poster,
                shows: [],
            });
        }

        map.get(id).shows.push(s);
    });

    const groups = [...map.values()];

    groups.forEach((g) =>
        g.shows.sort(
            (a, b) =>
                minutesOf(a.start_time) - minutesOf(b.start_time) ||
                String(a.id).localeCompare(String(b.id), undefined, { numeric: true })
        )
    );

    const byTitle = (a, b) =>
        a.title.localeCompare(b.title, "en", { sensitivity: "base" });

    groups.sort(
        sortBy === "alpha"
            ? byTitle
            : (a, b) =>
                  minutesOf(a.shows[0].start_time) -
                      minutesOf(b.shows[0].start_time) || byTitle(a, b)
    );

    return groups;
};

/* Works out the real status from the show's date + start/end time.
   "cancelled" is never overridden. */
const getLiveStatus = (show, now) => {
    if (show.status === "cancelled") return "cancelled";

    const day = dateKey(show.show_date);
    if (!day) return show.status;

    const start = new Date(`${day}T${hhmm(show.start_time)}:00`);
    const end = new Date(`${day}T${hhmm(show.end_time)}:00`);

    // show that ends after midnight (e.g. 11:30 PM to 1:45 AM)
    if (end <= start) end.setDate(end.getDate() + 1);

    if (now >= end) return "completed";
    if (now >= start) return "running";
    return "scheduled";
};

/* What customers can actually do with a show right now.
   Booking can only be opened or closed for shows that have not started. */
const bookingInfo = (show) => {
    const open = show.booking_status === "open";

    if (show.status === "cancelled") {
        return { tone: "muted", label: "Closed", note: "Show cancelled" };
    }

    if (show.status === "completed") {
        return { tone: "muted", label: "Ended", note: "Show finished" };
    }

    if (show.status === "running") {
        return {
            tone: "warn",
            label: open ? "Open" : "Closed",
            note: "Show has started, no new bookings",
        };
    }

    return open
        ? { tone: "open", label: "Booking open", note: "Customers can book" }
        : { tone: "closed", label: "Booking closed", note: "Hidden from customers" };
};

export default function ManagerShows() {
    // the theatre id always comes from the manager's own theatre (my-theatre)
    const [theatreId, setTheatreId] = useState(null);

    const [rawShows, setRawShows] = useState([]);
    const [movies, setMovies] = useState([]);
    const [screens, setScreens] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [bookingFilter, setBookingFilter] = useState("all");
    const [dateFilter, setDateFilter] = useState("");
    const [range, setRange] = useState("today");

    // how the movies of a day are ordered: "time" or "alpha" (remembered)
    const [sortBy, setSortBy] = useState(() => {
        try {
            return localStorage.getItem(SORT_KEY) === "alpha" ? "alpha" : "time";
        } catch {
            return "time";
        }
    });

    const changeSort = (value) => {
        setSortBy(value);

        try {
            localStorage.setItem(SORT_KEY, value);
        } catch {
            // storage not available: the choice just is not remembered
        }
    };

    const [creating, setCreating] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [toast, setToast] = useState(null);

    // booking: the show whose "Close booking" is waiting for a second click
    const [askCloseId, setAskCloseId] = useState(null);

    // booking for all shows of one movie: the review dialog and its progress
    const [bulkAsk, setBulkAsk] = useState(null);
    const [bulkRun, setBulkRun] = useState(null);   // { done, total } while it runs

    // current time, ticks every 30 seconds so statuses update on screen
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 30 * 1000);
        return () => clearInterval(timer);
    }, []);

    // the "are you sure" on a single show goes away by itself
    useEffect(() => {
        if (askCloseId === null) return undefined;

        const timer = setTimeout(() => setAskCloseId(null), 8000);
        return () => clearTimeout(timer);
    }, [askCloseId]);

    // "today" and "tomorrow" follow the clock, so they change at midnight
    const todayStr = keyOf(now);
    const tomorrowStr = keyOf(
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    );

    const notify = useCallback(
        (message, type = "success") => setToast({ message, type }),
        []
    );

    const resolveTheatre = useCallback(async () => {
        setLoading(true);
        setLoadError("");
        try {
            const id = await fetchMyTheatreId();
            if (id) setTheatreId(id);
            else throw new Error("Could not find your theatre.");
        } catch (err) {
            setLoadError(getError(err, "Could not find your theatre."));
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        resolveTheatre();
    }, [resolveTheatre]);

    /* ---------- load ---------- */
    // silent = true -> background refresh (no loading skeleton, no error screen)
    const load = useCallback(
        async (silent = false) => {
            if (!theatreId) return;

            if (!silent) {
                setLoading(true);
                setLoadError("");
            }

            try {
                const body = await managerApi.getAllShows(theatreId);

                // booking_status is kept even if normalizeShow does not copy it
                setRawShows(
                    toList(body).map((item) => ({
                        ...normalizeShow(item),
                        booking_status: item?.booking_status === "open" ? "open" : "closed",
                    }))
                );
            } catch (err) {
                if (!silent) setLoadError(getError(err, "Could not load shows."));
            } finally {
                if (!silent) setLoading(false);
            }
        },
        [theatreId]
    );

    useEffect(() => {
        load();
    }, [load]);

    // background refresh every minute so the page matches the database
    useEffect(() => {
        if (!theatreId) return undefined;

        const timer = setInterval(() => load(true), 60 * 1000);
        return () => clearInterval(timer);
    }, [theatreId, load]);

    // movies + this theatre's screens (used by the picker and to name each show)
    useEffect(() => {
        if (!theatreId) return undefined;
        let ignore = false;
        (async () => {
            const [m, sc] = await Promise.allSettled([
                fetchMovies(),
                fetchScreens(theatreId),
            ]);
            if (ignore) return;
            if (m.status === "fulfilled") setMovies(m.value);
            else notify(getError(m.reason, "Could not load movies."), "error");
            if (sc.status === "fulfilled") setScreens(sc.value);
            else notify(getError(sc.reason, "Could not load screens."), "error");
        })();
        return () => {
            ignore = true;
        };
    }, [theatreId, notify]);

    // attach movie title/poster, screen name and LIVE status to every show
    const shows = useMemo(() => {
        const movieMap = Object.fromEntries(movies.map((m) => [String(m.id), m]));
        const screenMap = Object.fromEntries(screens.map((x) => [String(x.id), x]));
        return rawShows.map((s) => {
            const m = movieMap[String(s.movie_id)];
            const sc = screenMap[String(s.screen_id)];
            return {
                ...s,
                status: getLiveStatus(s, now),
                movie_title: m?.title ?? s.movie_title,
                movie_poster: m?.poster_url ?? s.movie_poster,
                screen_name: sc ? screenName(sc) : s.screen_name,
            };
        });
    }, [rawShows, movies, screens, now]);

    /* ---------- classification: today / tomorrow / upcoming / past ---------- */

    const classify = useCallback(
        (show) => {
            const key = dateKey(show.show_date);

            if (key === todayStr) return "today";
            if (key === tomorrowStr) return "tomorrow";
            if (key > tomorrowStr) return "upcoming";
            return "past";
        },
        [todayStr, tomorrowStr]
    );

    // search + status + booking filter (the tab counts use this, so they match what you search for)
    const baseFiltered = useMemo(() => {
        const q = search.trim().toLowerCase();

        return shows.filter((s) => {
            if (statusFilter !== "all" && s.status !== statusFilter) return false;
            if (bookingFilter !== "all" && s.booking_status !== bookingFilter)
                return false;
            if (q && !`${movieName(s)} ${screenName(s)}`.toLowerCase().includes(q))
                return false;
            return true;
        });
    }, [shows, search, statusFilter, bookingFilter]);

    const counts = useMemo(() => {
        const result = { today: 0, tomorrow: 0, upcoming: 0, past: 0, all: 0 };

        baseFiltered.forEach((s) => {
            result[classify(s)] += 1;
            result.all += 1;
        });

        return result;
    }, [baseFiltered, classify]);

    // the first time the page loads, open the first tab that has shows
    const pickedRange = useRef(false);

    useEffect(() => {
        if (pickedRange.current || loading || !theatreId) return;

        pickedRange.current = true;

        const total = { today: 0, tomorrow: 0, upcoming: 0, past: 0 };
        shows.forEach((s) => {
            total[classify(s)] += 1;
        });

        const first = ["today", "tomorrow", "upcoming", "past"].find(
            (key) => total[key] > 0
        );

        if (first) setRange(first);
    }, [loading, theatreId, shows, classify]);

    // sections shown on the page. Each section is a list of days,
    // and each day is a list of movies (with all the times of that movie together).
    const sections = useMemo(() => {
        const list = dateFilter
            ? baseFiltered.filter((s) => dateKey(s.show_date) === dateFilter)
            : range === "all"
            ? baseFiltered
            : baseFiltered.filter((s) => classify(s) === range);

        const sorted = [...list].sort(
            (a, b) =>
                dateKey(a.show_date).localeCompare(dateKey(b.show_date)) ||
                minutesOf(a.start_time) - minutesOf(b.start_time)
        );

        const buckets = { today: [], tomorrow: [], upcoming: [], past: [] };
        sorted.forEach((s) => buckets[classify(s)].push(s));

        return SECTION_ORDER.filter((key) => buckets[key].length > 0).map((key) => {
            const byDay = new Map();

            buckets[key].forEach((s) => {
                const day = dateKey(s.show_date);
                if (!byDay.has(day)) byDay.set(day, []);
                byDay.get(day).push(s);
            });

            // [dayKey, [movie groups]]
            const days = [...byDay.entries()].map(([day, dayShows]) => [
                day,
                groupByMovie(dayShows, sortBy),
            ]);

            // past shows: most recent day first
            if (key === "past") days.reverse();

            return {
                key,
                label: SECTION_LABEL[key],
                count: buckets[key].length,
                days,
            };
        });
    }, [baseFiltered, range, dateFilter, classify, sortBy]);

    // headings only make sense when several sections are on screen
    const showHeadings = range === "all" && !dateFilter;

    const stats = useMemo(() => {
        return {
            total: shows.length,
            upcoming: shows.filter((s) => s.status === "scheduled").length,
            bookable: shows.filter(
                (s) => s.status === "scheduled" && s.booking_status === "open"
            ).length,
            cancelled: shows.filter((s) => s.status === "cancelled").length,
        };
    }, [shows]);

    // upcoming shows that customers cannot book yet
    const closedUpcoming = stats.upcoming - stats.bookable;

    const hasFilters =
        search || statusFilter !== "all" || bookingFilter !== "all" || dateFilter;

    /* ---------- status change (manual: only scheduled <-> cancelled) ---------- */
    const handleStatus = async (show, status) => {
        if (status === show.status) return;
        setBusyId(show.id);
        try {
            await managerApi.updateShowStatus(theatreId, show.id, status);

            // cancelling also closes booking on the server
            setRawShows((prev) =>
                prev.map((s) =>
                    s.id === show.id
                        ? {
                              ...s,
                              status,
                              booking_status:
                                  status === "cancelled" ? "closed" : s.booking_status,
                          }
                        : s
                )
            );

            notify(
                status === "scheduled"
                    ? "Show restored. Booking is closed, open it when you are ready."
                    : `Status changed to ${STATUS_LABEL[status] || status}.`
            );

            load(true);
        } catch (err) {
            notify(getError(err, "Could not change the status."), "error");
        } finally {
            setBusyId(null);
        }
    };

    /* ---------- booking: open / close ONE show ---------- */

    const setBookingLocally = (id, value) =>
        setRawShows((prev) =>
            prev.map((s) => (s.id === id ? { ...s, booking_status: value } : s))
        );

    const changeBooking = async (show, next) => {
        setAskCloseId(null);
        setBusyId(show.id);

        try {
            // Look at the real state first, so a card that is out of date can never
            // flip a booking by mistake.
            let current = null;

            try {
                current = toOne(await managerApi.getShowById(theatreId, show.id))
                    ?.booking_status;
            } catch {
                // could not check: the server still decides below
            }

            if (current === next) {
                setBookingLocally(show.id, next);
                notify(`Booking was already ${next}. Nothing was changed.`);
                return;
            }

            await managerApi.updateShowBookingStatus(theatreId, show.id, next);

            setBookingLocally(show.id, next);

            notify(
                next === "open"
                    ? `Booking is open for ${movieName(show)} at ${formatTime12(show.start_time)}.`
                    : `Booking is closed for ${movieName(show)} at ${formatTime12(show.start_time)}.`
            );
        } catch (err) {
            notify(getError(err, "Could not change the booking."), "error");
            load(true);
        } finally {
            setBusyId(null);
        }
    };

    /* ---------- booking: open / close ALL shows of one movie on one day ---------- */

    const askBulk = (action, group, dayText) => {
        // only shows that have not started can change
        const scheduled = group.shows.filter((s) => s.status === "scheduled");

        const targets = scheduled.filter((s) =>
            action === "open" ? s.booking_status !== "open" : s.booking_status === "open"
        );

        setBulkAsk({
            action,
            title: group.title,
            dayText,
            targets,
            alreadyDone: scheduled.length - targets.length,
            skipped: group.shows.length - scheduled.length,
        });
    };

    const runBulk = async () => {
        const { action, targets } = bulkAsk;

        let changed = 0;
        let failed = 0;
        let firstError = "";

        setBulkRun({ done: 0, total: targets.length });

        // one by one: slow enough to follow, and a problem with one show never
        // stops the others
        for (const show of targets) {
            try {
                await managerApi.updateShowBookingStatus(theatreId, show.id, action);
                setBookingLocally(show.id, action);
                changed += 1;
            } catch (err) {
                failed += 1;
                if (!firstError) firstError = getError(err, "Could not change the booking.");
            }

            setBulkRun({ done: changed + failed, total: targets.length });
        }

        setBulkRun(null);
        setBulkAsk(null);
        load(true);

        const verb = action === "open" ? "opened" : "closed";

        if (failed === 0) {
            notify(`Booking ${verb} for ${plural(changed, "show")}.`);
        } else if (changed === 0) {
            notify(firstError, "error");
        } else {
            notify(
                `Booking ${verb} for ${plural(changed, "show")}. ${plural(failed, "show")} could not be changed: ${firstError}`,
                "error"
            );
        }
    };

    const showClosedShows = () => {
        setStatusFilter("scheduled");
        setBookingFilter("closed");
        setDateFilter("");
        setRange("all");
    };

    const emptyText = EMPTY_TEXT[dateFilter ? "all" : range];

    /* ---------- render ---------- */
    return (
        <section className="ms">
            <header className="ms-hero">
                <div className="ms-hero__top">
                    <div>
                        <h1>Shows</h1>
                        <p>Plan the screening timetable for your theatre.</p>
                    </div>
                    <button
                        type="button"
                        className="ms-btn ms-btn--brass"
                        onClick={() => setCreating(true)}
                    >
                        + Schedule a show
                    </button>
                </div>

                <dl className="ms-stats">
                    <div>
                        <dt>Total shows</dt>
                        <dd>{stats.total}</dd>
                    </div>
                    <div>
                        <dt>Upcoming</dt>
                        <dd>{stats.upcoming}</dd>
                    </div>
                    <div>
                        <dt>Open for booking</dt>
                        <dd>{stats.bookable}</dd>
                    </div>
                    <div>
                        <dt>Cancelled</dt>
                        <dd>{stats.cancelled}</dd>
                    </div>
                </dl>
            </header>

            {/* Today / Tomorrow / Upcoming / Past */}

            <div className="ms-tabs" role="tablist" aria-label="Show period">
                {RANGES.map((item) => {
                    const active = !dateFilter && range === item.key;

                    return (
                        <button
                            key={item.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            className={`ms-tab ${active ? "ms-tab--on" : ""}`}
                            onClick={() => {
                                setRange(item.key);
                                setDateFilter("");
                            }}
                        >
                            {item.label}
                            <span className="ms-tab__count">{counts[item.key]}</span>
                        </button>
                    );
                })}
            </div>

            {/* gentle reminder: customers only see shows whose booking is open */}
            {!loading && !loadError && closedUpcoming > 0 && (
                <div className="ms-hint" role="status">
                    <span>
                        <b>{plural(closedUpcoming, "upcoming show")}</b>{" "}
                        {closedUpcoming === 1 ? "is" : "are"} not open for booking yet.
                        Customers cannot see or book {closedUpcoming === 1 ? "it" : "them"}{" "}
                        until you open booking.
                    </span>

                    <button
                        type="button"
                        className="ms-btn ms-btn--small"
                        onClick={showClosedShows}
                    >
                        Show them
                    </button>
                </div>
            )}

            <div className="ms-toolbar">
                <input
                    className="ms-input ms-input--search"
                    type="search"
                    placeholder="Search by movie or screen"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search shows"
                />
                <select
                    className="ms-input"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                >
                    <option value="all">All statuses</option>
                    {STATUSES.map((s) => (
                        <option key={s} value={s}>
                            {STATUS_LABEL[s]}
                        </option>
                    ))}
                </select>
                <select
                    className="ms-input"
                    value={bookingFilter}
                    onChange={(e) => setBookingFilter(e.target.value)}
                    aria-label="Filter by booking"
                >
                    <option value="all">Any booking</option>
                    <option value="open">Booking open</option>
                    <option value="closed">Booking closed</option>
                </select>
                <input
                    className="ms-input"
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    aria-label="Pick a specific date"
                    title="Pick a specific date"
                />

                {/* order of the movies inside each day */}
                <div className="ms-sort" role="group" aria-label="Order movies by">
                    <span className="ms-sort__label">Movies</span>

                    <button
                        type="button"
                        className={`ms-sort__btn ${sortBy === "time" ? "is-on" : ""}`}
                        aria-pressed={sortBy === "time"}
                        onClick={() => changeSort("time")}
                    >
                        By time
                    </button>

                    <button
                        type="button"
                        className={`ms-sort__btn ${sortBy === "alpha" ? "is-on" : ""}`}
                        aria-pressed={sortBy === "alpha"}
                        onClick={() => changeSort("alpha")}
                    >
                        A–Z
                    </button>
                </div>

                {hasFilters && (
                    <button
                        type="button"
                        className="ms-btn ms-btn--ghost"
                        onClick={() => {
                            setSearch("");
                            setStatusFilter("all");
                            setBookingFilter("all");
                            setDateFilter("");
                        }}
                    >
                        Clear filters
                    </button>
                )}
            </div>

            {loading ? (
                <div className="ms-board" aria-busy="true">
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="ms-skeleton" />
                    ))}
                </div>
            ) : loadError ? (
                <div className="ms-empty">
                    <h3>Shows didn’t load</h3>
                    <p>{loadError}</p>
                    <button
                        className="ms-btn ms-btn--primary"
                        onClick={theatreId ? () => load() : resolveTheatre}
                    >
                        Try again
                    </button>
                </div>
            ) : sections.length === 0 ? (
                <div className="ms-empty">
                    <h3>{hasFilters ? "No shows match these filters" : emptyText[0]}</h3>
                    <p>
                        {hasFilters
                            ? "Change or clear the filters to see more shows."
                            : emptyText[1]}
                    </p>

                    {!hasFilters && range !== "past" && (
                        <button
                            className="ms-btn ms-btn--primary"
                            onClick={() => setCreating(true)}
                        >
                            Schedule a show
                        </button>
                    )}
                </div>
            ) : (
                sections.map((section) => (
                    <div className="ms-section" key={section.key}>
                        {showHeadings && (
                            <div className="ms-section__head">
                                <h2>{section.label}</h2>
                                <span>
                                    {section.count}{" "}
                                    {section.count === 1 ? "show" : "shows"}
                                </span>
                            </div>
                        )}

                        <div className="ms-board">
                            {section.days.map(([key, groups]) => {
                                const d = parseDate(key);
                                const isToday = key === todayStr;
                                const isTomorrow = key === tomorrowStr;

                                const dayWord = isToday
                                    ? "Today"
                                    : isTomorrow
                                    ? "Tomorrow"
                                    : d.toLocaleDateString("en-IN", {
                                          weekday: "short",
                                      });

                                const dayMonth = d.toLocaleDateString("en-IN", {
                                    month: "short",
                                });

                                return (
                                    <section className="ms-day" key={key}>
                                        <div className="ms-day__label">
                                            <strong>{d.getDate()}</strong>
                                            <span>{dayMonth}</span>
                                            <small>{dayWord}</small>
                                        </div>

                                        {/* one block per movie, with a gap between movies */}
                                        <div className="ms-movies">
                                            {groups.map((group) => {
                                                const openable = group.shows.filter(
                                                    (s) =>
                                                        s.status === "scheduled" &&
                                                        s.booking_status !== "open"
                                                ).length;

                                                const closable = group.shows.filter(
                                                    (s) =>
                                                        s.status === "scheduled" &&
                                                        s.booking_status === "open"
                                                ).length;

                                                const dayText = `${dayWord}, ${d.getDate()} ${dayMonth}`;

                                                return (
                                                    <article
                                                        className="ms-movie"
                                                        key={group.id}
                                                    >
                                                        <header className="ms-movie__head">
                                                            <Poster
                                                                key={group.poster}
                                                                url={group.poster}
                                                                title={group.title}
                                                                className="ms-poster--thumb"
                                                            />

                                                            <div className="ms-movie__title">
                                                                <h3>{group.title}</h3>
                                                                <p>
                                                                    {plural(
                                                                        group.shows.length,
                                                                        "show"
                                                                    )}
                                                                </p>

                                                                {/* booking for every show of this movie on this day */}
                                                                <div className="ms-movie__bulk">
                                                                    <span>All shows</span>

                                                                    <button
                                                                        type="button"
                                                                        className="ms-btn ms-btn--small ms-btn--go"
                                                                        disabled={openable === 0}
                                                                        title={
                                                                            openable === 0
                                                                                ? "No closed show can be opened"
                                                                                : `Open booking for ${plural(openable, "show")}`
                                                                        }
                                                                        onClick={() =>
                                                                            askBulk("open", group, dayText)
                                                                        }
                                                                    >
                                                                        Open booking
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        className="ms-btn ms-btn--small"
                                                                        disabled={closable === 0}
                                                                        title={
                                                                            closable === 0
                                                                                ? "No open show to close"
                                                                                : `Close booking for ${plural(closable, "show")}`
                                                                        }
                                                                        onClick={() =>
                                                                            askBulk("closed", group, dayText)
                                                                        }
                                                                    >
                                                                        Close booking
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </header>

                                                        {/* all the times of this movie, side by side */}
                                                        <ul className="ms-slots">
                                                            {group.shows.map((s) => {
                                                                const info = bookingInfo(s);

                                                                return (
                                                                    <li
                                                                        key={s.id}
                                                                        className={`ms-slot ms-slot--${s.status}`}
                                                                        aria-busy={busyId === s.id}
                                                                    >
                                                                        <div className="ms-slot__time">
                                                                            <b>
                                                                                {formatTime12(
                                                                                    s.start_time
                                                                                )}
                                                                            </b>
                                                                            <span>
                                                                                to{" "}
                                                                                {formatTime12(
                                                                                    s.end_time
                                                                                )}
                                                                            </span>
                                                                        </div>

                                                                        <p className="ms-slot__meta">
                                                                            {screenName(s)}
                                                                            <i aria-hidden="true">
                                                                                ·
                                                                            </i>
                                                                            {priceLabel(s)}
                                                                        </p>

                                                                        <div className="ms-slot__status">
                                                                            <StatusBadge
                                                                                status={s.status}
                                                                            />

                                                                            {/* managers can only cancel / restore shows that
                                                                                haven't started; running and completed are automatic */}
                                                                            {(s.status ===
                                                                                "scheduled" ||
                                                                                s.status ===
                                                                                    "cancelled") && (
                                                                                <select
                                                                                    className="ms-status-select"
                                                                                    value={s.status}
                                                                                    disabled={
                                                                                        busyId ===
                                                                                        s.id
                                                                                    }
                                                                                    onChange={(e) =>
                                                                                        handleStatus(
                                                                                            s,
                                                                                            e.target
                                                                                                .value
                                                                                        )
                                                                                    }
                                                                                    aria-label={`Change status of ${movieName(s)}`}
                                                                                >
                                                                                    <option value="scheduled">
                                                                                        {
                                                                                            STATUS_LABEL.scheduled
                                                                                        }
                                                                                    </option>
                                                                                    <option value="cancelled">
                                                                                        {
                                                                                            STATUS_LABEL.cancelled
                                                                                        }
                                                                                    </option>
                                                                                </select>
                                                                            )}
                                                                        </div>

                                                                        {/* booking: what customers can do + one clear action */}
                                                                        <div className="ms-slot__booking">
                                                                            <span
                                                                                className={`ms-pill ms-pill--${info.tone}`}
                                                                            >
                                                                                <i aria-hidden="true" />
                                                                                {info.label}
                                                                            </span>

                                                                            <small>{info.note}</small>

                                                                            {s.status ===
                                                                                "scheduled" &&
                                                                                (askCloseId === s.id ? (
                                                                                    <div
                                                                                        className="ms-ask"
                                                                                        role="alert"
                                                                                    >
                                                                                        <span>
                                                                                            Stop
                                                                                            customers
                                                                                            from
                                                                                            booking
                                                                                            this show?
                                                                                        </span>

                                                                                        <div>
                                                                                            <button
                                                                                                type="button"
                                                                                                className="ms-btn ms-btn--small ms-btn--danger-solid"
                                                                                                onClick={() =>
                                                                                                    changeBooking(
                                                                                                        s,
                                                                                                        "closed"
                                                                                                    )
                                                                                                }
                                                                                            >
                                                                                                Yes, close
                                                                                                booking
                                                                                            </button>

                                                                                            <button
                                                                                                type="button"
                                                                                                className="ms-btn ms-btn--small"
                                                                                                onClick={() =>
                                                                                                    setAskCloseId(
                                                                                                        null
                                                                                                    )
                                                                                                }
                                                                                            >
                                                                                                Keep open
                                                                                            </button>
                                                                                        </div>
                                                                                    </div>
                                                                                ) : s.booking_status ===
                                                                                  "open" ? (
                                                                                    <button
                                                                                        type="button"
                                                                                        className="ms-btn ms-btn--small"
                                                                                        disabled={
                                                                                            busyId ===
                                                                                            s.id
                                                                                        }
                                                                                        onClick={() =>
                                                                                            setAskCloseId(
                                                                                                s.id
                                                                                            )
                                                                                        }
                                                                                    >
                                                                                        Close booking
                                                                                    </button>
                                                                                ) : (
                                                                                    <button
                                                                                        type="button"
                                                                                        className="ms-btn ms-btn--small ms-btn--go"
                                                                                        disabled={
                                                                                            busyId ===
                                                                                            s.id
                                                                                        }
                                                                                        onClick={() =>
                                                                                            changeBooking(
                                                                                                s,
                                                                                                "open"
                                                                                            )
                                                                                        }
                                                                                    >
                                                                                        Open booking
                                                                                    </button>
                                                                                ))}
                                                                        </div>

                                                                        {/* edit only upcoming shows; finished shows stay
                                                                            in the list as a record and cannot be deleted */}
                                                                        <div className="ms-slot__actions">
                                                                            {s.status ===
                                                                                "scheduled" && (
                                                                                <button
                                                                                    type="button"
                                                                                    className="ms-btn ms-btn--small"
                                                                                    onClick={() =>
                                                                                        setEditing(s)
                                                                                    }
                                                                                >
                                                                                    Edit
                                                                                </button>
                                                                            )}

                                                                            {(s.status ===
                                                                                "scheduled" ||
                                                                                s.status ===
                                                                                    "cancelled") && (
                                                                                <button
                                                                                    type="button"
                                                                                    className="ms-btn ms-btn--small ms-btn--danger"
                                                                                    onClick={() =>
                                                                                        setDeleting(s)
                                                                                    }
                                                                                >
                                                                                    Delete
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    </li>
                                                                );
                                                            })}
                                                        </ul>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                    </section>
                                );
                            })}
                        </div>
                    </div>
                ))
            )}

            {creating && (
                <CreateShow
                    theatreId={theatreId}
                    movies={movies}
                    screens={screens}
                    shows={shows}
                    notify={notify}
                    onClose={() => setCreating(false)}
                    onCreated={() => {
                        setCreating(false);
                        load();
                    }}
                />
            )}

            {editing && (
                <UpdateShow
                    theatreId={theatreId}
                    movies={movies}
                    screens={screens}
                    shows={shows}
                    show={editing}
                    notify={notify}
                    onClose={() => setEditing(null)}
                    onUpdated={() => {
                        setEditing(null);
                        load();
                    }}
                />
            )}

            {deleting && (
                <DeleteShow
                    theatreId={theatreId}
                    show={deleting}
                    notify={notify}
                    onClose={() => setDeleting(null)}
                    onDeleted={(id) => {
                        setRawShows((prev) => prev.filter((s) => s.id !== id));
                        setDeleting(null);
                    }}
                />
            )}

            {/* review before opening / closing booking for all shows of a movie */}
            {bulkAsk && (
                <Modal
                    title={`${bulkAsk.action === "open" ? "Open" : "Close"} booking for ${plural(
                        bulkAsk.targets.length,
                        "show"
                    )}?`}
                    subtitle={`${bulkAsk.title} · ${bulkAsk.dayText}`}
                    onClose={() => !bulkRun && setBulkAsk(null)}
                >
                    <div className="ms-confirm">
                        <p>
                            {bulkAsk.action === "open" ? (
                                <>
                                    These shows will be <b>opened</b>. Customers will be able to
                                    see and book them:
                                </>
                            ) : (
                                <>
                                    These shows will be <b>closed</b>. New customers will not be
                                    able to book them:
                                </>
                            )}
                        </p>

                        <ul className="ms-confirm__list">
                            {bulkAsk.targets.map((s) => (
                                <li key={s.id}>
                                    <b>{formatTime12(s.start_time)}</b>
                                    <span>{screenName(s)}</span>
                                </li>
                            ))}
                        </ul>

                        {bulkAsk.alreadyDone > 0 && (
                            <p className="ms-confirm__note">
                                {plural(bulkAsk.alreadyDone, "show")} already{" "}
                                {bulkAsk.action === "open" ? "open" : "closed"} will not be
                                changed.
                            </p>
                        )}

                        {bulkAsk.skipped > 0 && (
                            <p className="ms-confirm__note">
                                {plural(bulkAsk.skipped, "show")} that already started, ended or
                                were cancelled {bulkAsk.skipped === 1 ? "is" : "are"} left out.
                            </p>
                        )}

                        <p className="ms-confirm__note">
                            {bulkAsk.action === "open"
                                ? "Nothing will be closed."
                                : "Customers who are already paying can still finish their booking."}
                        </p>

                        {bulkRun && (
                            <div className="ms-progress" aria-live="polite">
                                <div className="ms-progress__bar">
                                    <i
                                        style={{
                                            width: `${
                                                bulkRun.total
                                                    ? (bulkRun.done / bulkRun.total) * 100
                                                    : 0
                                            }%`,
                                        }}
                                    />
                                </div>
                                <span>
                                    {bulkRun.done} of {bulkRun.total} done
                                </span>
                            </div>
                        )}
                    </div>

                    <footer className="ms-form__foot">
                        <button
                            type="button"
                            className="ms-btn ms-btn--ghost"
                            onClick={() => setBulkAsk(null)}
                            disabled={Boolean(bulkRun)}
                        >
                            Go back
                        </button>

                        <button
                            type="button"
                            className={`ms-btn ${
                                bulkAsk.action === "open"
                                    ? "ms-btn--go"
                                    : "ms-btn--danger-solid"
                            }`}
                            onClick={runBulk}
                            disabled={Boolean(bulkRun) || bulkAsk.targets.length === 0}
                        >
                            {bulkRun
                                ? "Working…"
                                : bulkAsk.action === "open"
                                ? `Yes, open ${plural(bulkAsk.targets.length, "show")}`
                                : `Yes, close ${plural(bulkAsk.targets.length, "show")}`}
                        </button>
                    </footer>
                </Modal>
            )}

            <Toast toast={toast} onClose={() => setToast(null)} />
        </section>
    );
}