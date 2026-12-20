// src/features/admin/pages/shows/AdminShows.jsx

import { useCallback, useEffect, useRef, useState } from "react";
import { PERMISSIONS } from "../../../../constrants/roles";
import adminApi from "../../api/adminApi";
import "./AdminShows.css";

const PAGE_SIZE = 20;
const DAY_CHIPS = 10;

const STATUS_OPTIONS = [
    { value: "", label: "All statuses" },
    { value: "scheduled", label: "Scheduled" },
    { value: "running", label: "Running" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" }
];

const BOOKING_OPTIONS = [
    { value: "", label: "Any booking" },
    { value: "open", label: "Booking open" },
    { value: "closed", label: "Booking closed" }
];

/* ------------------------------ date helpers ------------------------------ */

const pad = (n) => String(n).padStart(2, "0");

const toISODate = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const fromISODate = (value) => {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
};

const addDays = (value, n) => {
    const d = fromISODate(value);
    d.setDate(d.getDate() + n);
    return toISODate(d);
};

const todayISO = () => toISODate(new Date());

const longDate = (value) =>
    fromISODate(value).toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

const chipLabel = (value) => {

    const today = todayISO();

    if (value === today) return { top: "Today", bottom: fromISODate(value).getDate() };
    if (value === addDays(today, 1)) return { top: "Tomorrow", bottom: fromISODate(value).getDate() };

    const d = fromISODate(value);

    return {
        top: d.toLocaleDateString("en-IN", { weekday: "short" }),
        bottom: d.getDate()
    };
};

// "2026-12-20 18:30:00" -> "6:30 pm" (built from parts, so the time is never shifted)
const formatTime = (value) => {

    if (!value) return "";

    const [datePart, timePart = "00:00:00"] = String(value).split(" ");
    const [y, m, d] = datePart.split("-").map(Number);
    const [hh, mm] = timePart.split(":").map(Number);

    return new Date(y, m - 1, d, hh, mm).toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit"
    });
};

const getErrorMessage = (err, fallback) =>
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    fallback;

const useDebounce = (value, delay = 400) => {

    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);

    return debounced;
};


/* -------------------------------- component ------------------------------- */

const AdminShows = () => {

    const user = JSON.parse(localStorage.getItem("user") || "null");

    const canEdit = Boolean(
        user?.permissions?.includes(PERMISSIONS.SHOW_UPDATE)
    );

    // what the admin picked
    const [date, setDate] = useState(todayISO());
    const [theatreId, setTheatreId] = useState("");
    const [theatreName, setTheatreName] = useState("");
    const [movieId, setMovieId] = useState("");
    const [status, setStatus] = useState("");
    const [booking, setBooking] = useState("");
    const [search, setSearch] = useState("");
    const [theatreSearch, setTheatreSearch] = useState("");
    const [page, setPage] = useState(1);

    const debouncedSearch = useDebounce(search);
    const debouncedTheatreSearch = useDebounce(theatreSearch);

    // what the server returned
    const [theatres, setTheatres] = useState([]);
    const [totals, setTotals] = useState({ total_shows: 0, open_shows: 0 });
    const [movies, setMovies] = useState([]);
    const [shows, setShows] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });

    const [loading, setLoading] = useState(true);
    const [theatresLoading, setTheatresLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState(null);   // { type: "success" | "error", text }

    const [busyId, setBusyId] = useState(null);
    const [bulkBusy, setBulkBusy] = useState(false);
    const [bulkDateScope, setBulkDateScope] = useState("date");   // "date" | "all"

    // ignore answers of requests that are no longer the latest
    const showsReq = useRef(0);
    const theatresReq = useRef(0);
    const moviesReq = useRef(0);


    /* ------------------------------ data loading ----------------------------- */

    const loadShows = useCallback(async (silent = false) => {

        const id = ++showsReq.current;

        if (!silent) setLoading(true);

        setError("");

        try {

            const response = await adminApi.getAllShows({
                date,
                theatreId: theatreId || undefined,
                movieId: movieId || undefined,
                status: status || undefined,
                bookingStatus: booking || undefined,
                search: debouncedSearch.trim() || undefined,
                page,
                limit: PAGE_SIZE
            });

            if (id !== showsReq.current) return;

            setShows(response.data || []);
            setPagination(response.pagination || { page: 1, total: 0, totalPages: 1 });

        } catch (err) {

            if (id !== showsReq.current) return;

            setError(getErrorMessage(err, "Failed to load shows"));

        } finally {

            if (id === showsReq.current) setLoading(false);
        }

    }, [date, theatreId, movieId, status, booking, debouncedSearch, page]);


    const loadTheatres = useCallback(async () => {

        const id = ++theatresReq.current;

        try {

            const response = await adminApi.getShowTheatres({
                date,
                search: debouncedTheatreSearch.trim() || undefined
            });

            if (id !== theatresReq.current) return;

            setTheatres(response.data?.theatres || []);
            setTotals(response.data?.totals || { total_shows: 0, open_shows: 0 });

        } catch {
            // the theatre panel is a helper: the table shows its own errors

        } finally {

            if (id === theatresReq.current) setTheatresLoading(false);
        }

    }, [date, debouncedTheatreSearch]);


    const loadMovies = useCallback(async () => {

        const id = ++moviesReq.current;

        try {

            const response = await adminApi.getShowMovies({
                date,
                theatreId: theatreId || undefined
            });

            if (id !== moviesReq.current) return;

            setMovies(response.data || []);

        } catch {
            setMovies([]);
        }

    }, [date, theatreId]);


    useEffect(() => { loadShows(); }, [loadShows]);
    useEffect(() => { loadTheatres(); }, [loadTheatres]);
    useEffect(() => { loadMovies(); }, [loadMovies]);

    const refreshAll = () =>
        Promise.all([loadShows(true), loadTheatres(), loadMovies()]);


    /* -------------------------------- choosing ------------------------------- */

    const selectDate = (value) => {
        if (!value) return;
        setDate(value);
        setMovieId("");
        setPage(1);
    };

    const selectTheatre = (id, name = "") => {
        setTheatreId(id);
        setTheatreName(name);
        setMovieId("");
        setPage(1);
    };

    const changeFilter = (setter) => (event) => {
        setter(event.target.value);
        setPage(1);
    };

    const hasFilters = movieId || status || booking || search;

    const clearFilters = () => {
        setMovieId("");
        setStatus("");
        setBooking("");
        setSearch("");
        setPage(1);
    };

    const selectedMovie = movies.find((m) => String(m.id) === movieId);

    const days = Array.from({ length: DAY_CHIPS }, (_, i) => addDays(todayISO(), i));


    /* -------------------------------- actions -------------------------------- */

    const replaceShow = (updated) => {
        if (!updated?.id) return;

        setShows((prev) =>
            prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s))
        );
    };

    const toggleBooking = async (show) => {

        const next = show.booking_status === "open" ? "closed" : "open";

        setBusyId(show.id);
        setNotice(null);

        try {

            const response = await adminApi.updateShowBookingStatus(show.id, next);

            replaceShow(response.data);

            setNotice({
                type: "success",
                text: `Booking ${next}: ${show.movie_title}, ${formatTime(show.start_time)}`
            });

            refreshAll();

        } catch (err) {

            setNotice({ type: "error", text: getErrorMessage(err, "Failed to update booking") });

        } finally {

            setBusyId(null);
        }
    };

    const toggleCancel = async (show) => {

        const next = show.status === "cancelled" ? "scheduled" : "cancelled";

        if (
            next === "cancelled" &&
            !window.confirm(
                `Cancel the ${formatTime(show.start_time)} show of "${show.movie_title}" at ${show.theatre_name}?`
            )
        ) {
            return;
        }

        setBusyId(show.id);
        setNotice(null);

        try {

            await adminApi.updateShowStatus(show.id, next);

            await refreshAll();

            setNotice({
                type: "success",
                text: next === "cancelled" ? "Show cancelled" : "Show restored"
            });

        } catch (err) {

            setNotice({ type: "error", text: getErrorMessage(err, "Failed to update show") });

        } finally {

            setBusyId(null);
        }
    };

    // open / close booking for everything inside the current theatre / movie / date choice
    const bulkUpdate = async (bookingStatus) => {

        const scopeDate = bulkDateScope === "date" ? date : null;

        const where = [
            theatreId ? theatreName : "all theatres",
            selectedMovie ? selectedMovie.title : "all movies",
            scopeDate ? longDate(scopeDate) : "all upcoming dates"
        ].join(" · ");

        if (
            !window.confirm(
                `${bookingStatus === "open" ? "Open" : "Close"} booking for:\n${where}`
            )
        ) {
            return;
        }

        setBulkBusy(true);
        setNotice(null);

        try {

            const response = await adminApi.updateBookingStatusBulk({
                booking_status: bookingStatus,
                theatre_id: theatreId || null,
                movie_id: movieId || null,
                date: scopeDate
            });

            await refreshAll();

            setNotice({ type: "success", text: response.message });

        } catch (err) {

            setNotice({ type: "error", text: getErrorMessage(err, "Failed to update booking") });

        } finally {

            setBulkBusy(false);
        }
    };


    /* --------------------------------- render -------------------------------- */

    const from = pagination.total === 0 ? 0 : (pagination.page - 1) * PAGE_SIZE + 1;
    const to = Math.min(pagination.page * PAGE_SIZE, pagination.total);

    const scopeReady = Boolean(theatreId || movieId);

    return (
        <div className="admin-page">

            <div className="admin-page-header">
                <div>
                    <h1>Shows</h1>
                    <p>Pick a date, then a theatre, to manage its shows and booking.</p>
                </div>
            </div>


            {notice && (
                <div className={`admin-shows-notice admin-shows-notice--${notice.type}`}>
                    <span>{notice.text}</span>

                    <button
                        type="button"
                        onClick={() => setNotice(null)}
                        aria-label="Dismiss"
                    >
                        ×
                    </button>
                </div>
            )}


            {/* ---------- Date bar ---------- */}

            <div className="admin-shows-datebar">

                <div className="admin-shows-datebar-top">

                    <button
                        type="button"
                        className="admin-shows-btn"
                        onClick={() => selectDate(addDays(date, -1))}
                        aria-label="Previous day"
                    >
                        ‹
                    </button>

                    <input
                        type="date"
                        value={date}
                        onChange={(e) => selectDate(e.target.value)}
                    />

                    <button
                        type="button"
                        className="admin-shows-btn"
                        onClick={() => selectDate(addDays(date, 1))}
                        aria-label="Next day"
                    >
                        ›
                    </button>

                    <button
                        type="button"
                        className="admin-shows-btn"
                        onClick={() => selectDate(todayISO())}
                        disabled={date === todayISO()}
                    >
                        Today
                    </button>

                    <strong className="admin-shows-datebar-label">
                        {longDate(date)}
                    </strong>

                </div>

                <div className="admin-shows-chips">
                    {days.map((d) => {

                        const label = chipLabel(d);

                        return (
                            <button
                                type="button"
                                key={d}
                                className={`admin-shows-chip ${d === date ? "is-active" : ""}`}
                                onClick={() => selectDate(d)}
                            >
                                <span>{label.top}</span>
                                <strong>{label.bottom}</strong>
                            </button>
                        );
                    })}
                </div>

            </div>


            <div className="admin-shows-layout">

                {/* ---------- Theatre panel ---------- */}

                <aside className="admin-shows-theatres">

                    <input
                        type="search"
                        placeholder="Find a theatre or city"
                        value={theatreSearch}
                        onChange={(e) => setTheatreSearch(e.target.value)}
                    />

                    <div className="admin-shows-theatre-list">

                        <button
                            type="button"
                            className={`admin-shows-theatre ${theatreId === "" ? "is-active" : ""}`}
                            onClick={() => selectTheatre("", "")}
                        >
                            <span className="admin-shows-theatre-name">All theatres</span>

                            <small>
                                {totals.total_shows} shows · {totals.open_shows} open
                            </small>
                        </button>

                        {theatresLoading ? (
                            <p className="admin-shows-muted">Loading theatres…</p>
                        ) : theatres.length === 0 ? (
                            <p className="admin-shows-muted">No theatres found.</p>
                        ) : (
                            theatres.map((t) => (
                                <button
                                    type="button"
                                    key={t.id}
                                    className={`admin-shows-theatre ${
                                        String(t.id) === theatreId ? "is-active" : ""
                                    } ${t.total_shows === 0 ? "is-empty" : ""}`}
                                    onClick={() => selectTheatre(String(t.id), t.name)}
                                >
                                    <span className="admin-shows-theatre-name">{t.name}</span>

                                    <small>
                                        {t.city ? `${t.city} · ` : ""}
                                        {t.total_shows === 0
                                            ? "No shows"
                                            : `${t.total_shows} shows · ${t.open_shows} open`}
                                    </small>
                                </button>
                            ))
                        )}

                    </div>

                </aside>


                {/* ---------- Main ---------- */}

                <section className="admin-shows-main">

                    <div className="admin-shows-toolbar">

                        <select value={movieId} onChange={changeFilter(setMovieId)}>
                            <option value="">All movies</option>

                            {movies.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.title} ({m.total_shows})
                                </option>
                            ))}
                        </select>

                        <select value={status} onChange={changeFilter(setStatus)}>
                            {STATUS_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>

                        <select value={booking} onChange={changeFilter(setBooking)}>
                            {BOOKING_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>

                        <input
                            type="search"
                            placeholder="Search movie or theatre"
                            value={search}
                            onChange={changeFilter(setSearch)}
                        />

                        {hasFilters && (
                            <button type="button" className="admin-shows-btn" onClick={clearFilters}>
                                Clear
                            </button>
                        )}

                    </div>


                    {canEdit && (
                        <div className="admin-shows-bulk">

                            <div className="admin-shows-bulk-text">
                                <strong>Booking control</strong>

                                <span>
                                    {scopeReady
                                        ? `${theatreId ? theatreName : "All theatres"} · ${
                                              selectedMovie ? selectedMovie.title : "All movies"
                                          }`
                                        : "Pick a theatre or a movie to open or close booking in bulk."}
                                </span>
                            </div>

                            <select
                                value={bulkDateScope}
                                onChange={(e) => setBulkDateScope(e.target.value)}
                                disabled={!scopeReady}
                            >
                                <option value="date">This date only</option>
                                <option value="all">All upcoming dates</option>
                            </select>

                            <button
                                type="button"
                                className="admin-shows-btn admin-shows-btn--primary"
                                onClick={() => bulkUpdate("open")}
                                disabled={bulkBusy || !scopeReady}
                            >
                                Open all
                            </button>

                            <button
                                type="button"
                                className="admin-shows-btn admin-shows-btn--danger"
                                onClick={() => bulkUpdate("closed")}
                                disabled={bulkBusy || !scopeReady}
                            >
                                Close all
                            </button>

                        </div>
                    )}


                    {loading ? (

                        <div className="admin-empty-state">
                            <p>Loading shows…</p>
                        </div>

                    ) : error ? (

                        <div className="admin-inline-error">
                            <p>{error}</p>

                            <button type="button" onClick={() => loadShows()}>
                                Try again
                            </button>
                        </div>

                    ) : shows.length === 0 ? (

                        <div className="admin-empty-state">
                            <p>
                                No shows on {longDate(date)}
                                {theatreId ? ` at ${theatreName}` : ""}
                                {hasFilters ? " for these filters" : ""}.
                            </p>

                            <p>Try another date from the bar above.</p>
                        </div>

                    ) : (

                        <>
                            <div className="admin-shows-table-wrap">

                                <table className="admin-shows-table">

                                    <thead>
                                        <tr>
                                            <th>Time</th>
                                            <th>Movie</th>
                                            <th>{theatreId ? "Screen" : "Theatre / Screen"}</th>
                                            <th>Language</th>
                                            <th>Status</th>
                                            <th>Booking</th>
                                            {canEdit && <th>Actions</th>}
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {shows.map((show) => {

                                            const busy = busyId === show.id;
                                            const canOpen = show.status === "scheduled";

                                            return (
                                                <tr key={show.id}>

                                                    <td className="admin-shows-time">
                                                        <strong>{formatTime(show.start_time)}</strong>
                                                        <small>to {formatTime(show.end_time)}</small>
                                                    </td>

                                                    <td><strong>{show.movie_title}</strong></td>

                                                    <td>
                                                        {!theatreId && <div>{show.theatre_name}</div>}
                                                        <small>{show.screen_name}</small>
                                                    </td>

                                                    <td>{show.language || "-"}</td>

                                                    <td>
                                                        <span className={`admin-shows-badge admin-shows-badge--${show.status}`}>
                                                            {show.status}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <span className={`admin-shows-badge admin-shows-badge--${show.booking_status}`}>
                                                            {show.booking_status}
                                                        </span>
                                                    </td>

                                                    {canEdit && (
                                                        <td>
                                                            <div className="admin-shows-actions">

                                                                <button
                                                                    type="button"
                                                                    className="admin-shows-btn"
                                                                    onClick={() => toggleBooking(show)}
                                                                    disabled={
                                                                        busy ||
                                                                        (show.booking_status === "closed" && !canOpen)
                                                                    }
                                                                >
                                                                    {show.booking_status === "open"
                                                                        ? "Close booking"
                                                                        : "Open booking"}
                                                                </button>

                                                                {(show.status === "scheduled" ||
                                                                    show.status === "cancelled") && (
                                                                    <button
                                                                        type="button"
                                                                        className={
                                                                            show.status === "cancelled"
                                                                                ? "admin-shows-btn"
                                                                                : "admin-shows-btn admin-shows-btn--danger"
                                                                        }
                                                                        onClick={() => toggleCancel(show)}
                                                                        disabled={busy}
                                                                    >
                                                                        {show.status === "cancelled"
                                                                            ? "Restore"
                                                                            : "Cancel show"}
                                                                    </button>
                                                                )}

                                                            </div>
                                                        </td>
                                                    )}

                                                </tr>
                                            );
                                        })}

                                    </tbody>

                                </table>

                            </div>


                            <div className="admin-shows-pagination">

                                <span>
                                    Showing {from}–{to} of {pagination.total}
                                </span>

                                <div>
                                    <button
                                        type="button"
                                        className="admin-shows-btn"
                                        onClick={() => setPage(pagination.page - 1)}
                                        disabled={pagination.page <= 1}
                                    >
                                        Previous
                                    </button>

                                    <span>
                                        Page {pagination.page} of {pagination.totalPages}
                                    </span>

                                    <button
                                        type="button"
                                        className="admin-shows-btn"
                                        onClick={() => setPage(pagination.page + 1)}
                                        disabled={pagination.page >= pagination.totalPages}
                                    >
                                        Next
                                    </button>
                                </div>

                            </div>
                        </>
                    )}

                </section>

            </div>

        </div>
    );
};

export default AdminShows;