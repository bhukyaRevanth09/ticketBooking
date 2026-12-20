
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import theatreApi from "../api/theatreApi";
import { Poster,StateBox } from "../components/TheaterUi";
import {
    formatDuration,
    formatINR,
    formatTime12,
    getError,
    groupShowsByDay,
    hasStarted,
    locationLine,
    mapsUrl,
    parseDateKey,
    todayKey,
    toList,
    toOne,
} from "../components/theatreUtils";
import "./Theatres.css";

// Where a show time takes the user
const seatSelectionPath = (showId) => `/shows/${showId}/seats`;

// Updated screen specifications
const SCREEN_SPECS = [
    ["screen_type", "Screen type"],
    ["projection_format", "Projection format"],
    ["projection_technology", "Projection technology"],
    ["sound_system", "Sound system"],
];

// Convert database values into readable labels
const formatScreenValue = (key, value) => {
    if (!value) return "Not set";

    if (key === "projection_format") {
        return value.toUpperCase();
    }

    if (key === "projection_technology") {
        const labels = {
            digital: "Digital",
            laser: "Laser",
            imax_laser: "IMAX Laser",
        };

        return labels[value] || value;
    }

    if (key === "screen_type") {
        const labels = {
            standard: "Standard",
            imax: "IMAX",
            "4dx": "4DX",
            screenx: "ScreenX",
        };

        return labels[value] || value;
    }

    return value;
};

export default function TheatreDetails() {
    const { theatreId } = useParams();

    const [theatre, setTheatre] = useState(null);
    const [screens, setScreens] = useState([]);
    const [showBody, setShowBody] = useState(null);
    const [showsError, setShowsError] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notFound, setNotFound] = useState(false);
    const [selectedDay, setSelectedDay] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        setNotFound(false);
        setShowsError("");

        const [t, sc, sh] = await Promise.allSettled([
            theatreApi.getTheatreById(theatreId),
            theatreApi.getScreensByTheatreId(theatreId),
            theatreApi.getShowsByTheatreId(theatreId),
        ]);

        if (t.status === "rejected") {
            if (t.reason?.response?.status === 404) {
                setNotFound(true);
            } else {
                setError(getError(t.reason, "Could not load this theatre."));
            }

            setLoading(false);
            return;
        }

        setTheatre(toOne(t.value));

        setScreens(
            sc.status === "fulfilled"
                ? toList(sc.value)
                : []
        );

        if (sh.status === "fulfilled") {
            setShowBody(sh.value);
        } else {
            setShowBody(null);
            setShowsError(
                getError(sh.reason, "Could not load show timings.")
            );
        }

        setLoading(false);
    }, [theatreId]);

    useEffect(() => {
        load();
    }, [load]);

    const days = useMemo(
        () => (showBody ? groupShowsByDay(showBody) : []),
        [showBody]
    );

    // Pick today or the first available day
    useEffect(() => {
        if (!days.length) return;

        if (days.some((d) => d.key === selectedDay)) return;

        const today = todayKey();

        setSelectedDay(
            (days.find((d) => d.key >= today) || days[0]).key
        );
    }, [days, selectedDay]);

    const activeDay = days.find(
        (d) => d.key === selectedDay
    );

    if (loading) {
        return (
            <div className="th">
                <div className="th-wrap th-main" aria-busy="true">
                    <div className="th-skeleton th-skeleton--tall" />
                    <div className="th-skeleton" />
                </div>
            </div>
        );
    }

    if (notFound || error || !theatre) {
        return (
            <div className="th">
                <div className="th-wrap th-main">
                    <StateBox
                        title={
                            notFound
                                ? "Theatre not found"
                                : "This theatre didn’t load"
                        }
                        message={
                            notFound
                                ? "It may have been removed or is not open for bookings."
                                : error
                        }
                        action={notFound ? undefined : "Try again"}
                        onAction={load}
                    />

                    <p className="th-back th-back--center">
                        <Link to="/theatres">← All theatres</Link>
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="th">
            <header className="th-hero th-hero--detail">
                <div className="th-wrap">
                    <p className="th-back">
                        <Link to="/theatres">← All theatres</Link>
                    </p>

                    <h1>{theatre.name}</h1>

                    <p className="th-hero__address">
                        {[
                            theatre.address,
                            locationLine(theatre),
                            theatre.pincode,
                        ]
                            .filter(Boolean)
                            .join(", ")}
                    </p>

                    <div className="th-hero__links">
                        {theatre.phone && (
                            <a
                                className="th-chip"
                                href={`tel:${theatre.phone}`}
                            >
                                {theatre.phone}
                            </a>
                        )}

                        <a
                            className="th-chip"
                            href={mapsUrl(theatre)}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Get directions
                        </a>
                    </div>
                </div>
            </header>

            <main className="th-wrap th-main">
                {/* Shows section */}
                <section aria-labelledby="th-shows-title">
                    <h2 id="th-shows-title" className="th-section">
                        Shows
                    </h2>

                    {showsError ? (
                        <StateBox
                            title="Show timings didn’t load"
                            message={showsError}
                            action="Try again"
                            onAction={load}
                        />
                    ) : days.length === 0 ? (
                        <StateBox
                            title="No shows scheduled"
                            message="There are no shows in the next 7 days. Please check back soon."
                        />
                    ) : (
                        <>
                            <div
                                className="th-days"
                                role="tablist"
                                aria-label="Choose a date"
                            >
                                {days.map((d) => {
                                    const date = parseDateKey(d.key);
                                    const isToday = d.key === todayKey();

                                    return (
                                        <button
                                            key={d.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={d.key === selectedDay}
                                            className={`th-day ${
                                                d.key === selectedDay
                                                    ? "th-day--on"
                                                    : ""
                                            }`}
                                            onClick={() => setSelectedDay(d.key)}
                                        >
                                            <small>
                                                {isToday
                                                    ? "Today"
                                                    : date.toLocaleDateString(
                                                        "en-IN",
                                                        { weekday: "short" }
                                                    )}
                                            </small>

                                            <strong>{date.getDate()}</strong>

                                            <small>
                                                {date.toLocaleDateString(
                                                    "en-IN",
                                                    { month: "short" }
                                                )}
                                            </small>
                                        </button>
                                    );
                                })}
                            </div>

                            <ul className="th-movies">
                                {activeDay?.movies.map((m) => (
                                    <li
                                        key={m.id ?? m.title}
                                        className="th-movie"
                                    >
                                        <Poster
                                            url={m.poster_url}
                                            title={m.title}
                                        />

                                        <div className="th-movie__body">
                                            <h3>
                                                {m.id ? (
                                                    <Link to={`/movies/${m.id}`}>
                                                        {m.title}
                                                    </Link>
                                                ) : (
                                                    m.title
                                                )}
                                            </h3>

                                            <p className="th-movie__meta">
                                                {[
                                                    m.certificate,
                                                    m.language,
                                                    m.genre,
                                                    formatDuration(m.duration),
                                                ]
                                                    .filter(Boolean)
                                                    .join(" · ")}
                                            </p>

                                            <ul className="th-times">
                                                {m.shows.map((s) => {
                                                    const past =
                                                        s.date === todayKey() &&
                                                        hasStarted(s.date, s.time);

                                                    const label = (
                                                        <>
                                                            <b>{formatTime12(s.time)}</b>

                                                            <small>
                                                                {[
                                                                    s.screen,
                                                                    s.price
                                                                        ? `from ${formatINR(s.price)}`
                                                                        : "",
                                                                ]
                                                                    .filter(Boolean)
                                                                    .join(" · ")}
                                                            </small>
                                                        </>
                                                    );

                                                    return (
                                                        <li
                                                            key={
                                                                s.id ??
                                                                `${s.date}-${s.time}`
                                                            }
                                                        >
                                                            {past || !s.id ? (
                                                                <span className="th-time th-time--past">
                                                                    {label}
                                                                </span>
                                                            ) : (
                                                                <Link
                                                                    className="th-time"
                                                                    to={seatSelectionPath(s.id)}
                                                                >
                                                                    {label}
                                                                </Link>
                                                            )}
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </section>

                {/* Screens section */}
                {screens.length > 0 && (
                    <section aria-labelledby="th-screens-title">
                        <h2
                            id="th-screens-title"
                            className="th-section"
                        >
                            Screens
                        </h2>

                        <div className="th-screens">
                            {screens.map((s) => (
                                <article
                                    key={s.id}
                                    className="th-screen"
                                >
                                    <h3>
                                        {s.name ||
                                            `Screen ${s.screen_number ?? s.id}`}
                                    </h3>

                                    <dl>
                                        {SCREEN_SPECS
                                            .filter(([key]) => s[key])
                                            .map(([key, label]) => (
                                                <div key={key}>
                                                    <dt>{label}</dt>
                                                    <dd>
                                                        {formatScreenValue(
                                                            key,
                                                            s[key]
                                                        )}
                                                    </dd>
                                                </div>
                                            ))}

                                        {s.total_seats ? (
                                            <div>
                                                <dt>Capacity</dt>
                                                <dd>
                                                    {s.total_seats} seats
                                                </dd>
                                            </div>
                                        ) : null}
                                    </dl>
                                </article>
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}
