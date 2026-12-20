import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import theatreApi from "../api/theatreApi";
import "./TheatresMovieShow.css";

// Extract payload from Axios or API response.
const getPayload = (response) => {
    const body = response?.data ?? response;
    return body?.data ?? body;
};

// Format movie duration.
const formatDuration = (value) => {
    const minutes = Number(value);

    if (!minutes) return "";

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return hours
        ? `${hours}h ${remaining ? `${remaining}m` : ""}`.trim()
        : `${remaining}m`;
};

// Format date.
const formatDate = (value) => {
    if (!value) return "";

    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

// Extract YYYY-MM-DD from backend datetime.
const dateKey = (value) => String(value || "").slice(0, 10);

// Format backend datetime: 2026-12-11 17:00:00
const formatTime = (value) => {
    if (!value) return "";

    const time = String(value).slice(11, 16);

    if (!time) return "";

    const [hours, minutes] = time.split(":");
    const date = new Date();

    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
};

// Cheapest seat category price of a show, e.g. 150
const getStartingPrice = (show) => {
    const prices = (show.category_prices || [])
        .map((item) => Number(item.price))
        .filter(Number.isFinite);

    if (prices.length) return Math.min(...prices);

    return Number(show.price) > 0 ? Number(show.price) : null;
};

const formatPrice = (value) =>
    `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

// Determine show status: "upcoming" (can be booked), "running" or "completed".
const getShowStatus = (show) => {
    const phase = String(show.phase || "").toLowerCase();
    const status = String(show.status || "").toLowerCase();

    // The backend decides the phase using the theatre's local time.
    if (phase === "completed" || status === "completed") {
        return "completed";
    }

    if (phase === "running" || status === "running") {
        return "running";
    }

    if (phase === "booking" || phase === "upcoming") {
        return "upcoming";
    }

    // Fallback for shows without a phase: compare their times.
    const now = new Date();
    const start = new Date(String(show.start_time || "").replace(" ", "T"));
    const end = new Date(String(show.end_time || "").replace(" ", "T"));

    if (!Number.isNaN(start.getTime())) {
        if (start > now) return "upcoming";

        if (!Number.isNaN(end.getTime()) && now >= end) {
            return "completed";
        }

        return "running";
    }

    return "upcoming";
};

const getStatusLabel = (status) => {
    switch (status) {
        case "completed":
            return "Completed";

        case "running":
            return "Running";

        default:
            return "Upcoming";
    }
};

// Group shows by language.
const groupByLanguage = (shows) => {
    const groups = new Map();

    shows.forEach((show) => {
        const language = show.language || "Other";

        if (!groups.has(language)) {
            groups.set(language, []);
        }

        groups.get(language).push(show);
    });

    return [...groups.entries()];
};

// Today as YYYY-MM-DD (browser date)
const todayKey = () => {
    const now = new Date();

    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        "0"
    )}-${String(now.getDate()).padStart(2, "0")}`;
};

// Date labels.
const getDayLabel = (value) => {
    const date = new Date(`${value}T00:00:00`);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.getTime() === today.getTime()) return "Today";
    if (date.getTime() === tomorrow.getTime()) return "Tomorrow";
    if (date.getTime() === yesterday.getTime()) return "Yesterday";

    return date.toLocaleDateString("en-IN", {
        weekday: "short",
    });
};

const getErrorMessage = (error) => {
    return (
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to load theatres."
    );
};

export default function TheatresMovieShow() {
    const { movieId } = useParams();
    const navigate = useNavigate();

    const [movie, setMovie] = useState(null);
    const [theatres, setTheatres] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [selectedDate, setSelectedDate] = useState("");

    // Fetch movie and theatres from one API.
    const loadTheatres = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                await theatreApi.getTheatresByMovie(movieId);

            const payload = getPayload(response);

            setMovie(payload?.movie || null);

            setTheatres(
                Array.isArray(payload?.theatres)
                    ? payload.theatres
                    : []
            );
        } catch (err) {
            console.error("Failed to load movie theatres:", err);
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [movieId]);

    useEffect(() => {
        loadTheatres();
    }, [loadTheatres]);

    // Get available dates from show start_time.
    const dates = useMemo(() => {
        return [
            ...new Set(
                theatres.flatMap((theatre) =>
                    (theatre.shows || []).map((show) =>
                        dateKey(show.start_time)
                    )
                )
            ),
        ]
            .filter(Boolean)
            .sort();
    }, [theatres]);

    // Open on today (or the next day that has shows). Earlier days that only
    // have completed shows stay available as tabs but are not the default.
    const activeDate = dates.includes(selectedDate)
        ? selectedDate
        : dates.find((date) => date >= todayKey()) ??
          dates[dates.length - 1] ??
          "";

    // Search theatres and filter shows by date.
    // Do not remove completed or running shows.
    const visibleTheatres = useMemo(() => {
        const query = search.trim().toLowerCase();

        return theatres
            .map((theatre) => {
                const shows = (theatre.shows || [])
                    .filter(
                        (show) =>
                            dateKey(show.start_time) === activeDate
                    )
                    .sort((a, b) =>
                        String(a.start_time).localeCompare(
                            String(b.start_time)
                        )
                    );

                return {
                    ...theatre,
                    shows,
                };
            })
            .filter((theatre) => theatre.shows.length > 0)
            .filter((theatre) => {
                const searchable = [
                    theatre.name,
                    theatre.city,
                    theatre.state,
                    theatre.address,
                    theatre.pincode,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();

                return searchable.includes(query);
            });
    }, [theatres, activeDate, search]);

    const showCount = visibleTheatres.reduce(
        (total, theatre) => total + theatre.shows.length,
        0
    );

    // Movie genres.
    const genres = Array.isArray(movie?.genre)
        ? movie.genre
        : String(movie?.genre || "")
              .split(/[,/|&]+/)
              .map((item) => item.trim())
              .filter(Boolean);

    const duration = formatDuration(
        movie?.duration ?? movie?.duration_minutes
    );

    // Navigate to seat selection.
    const goToSeats = (showId) => {
        navigate(`/shows/${showId}/seats`);
    };

    // Loading state.
    if (loading) {
        return (
            <div className="mt-page" aria-busy="true">
                <div className="mt-skeleton mt-skeleton--hero" />

                <main className="mt-wrap mt-main">
                    <div className="mt-skeleton mt-skeleton--bar" />
                    <div className="mt-skeleton mt-skeleton--card" />
                    <div className="mt-skeleton mt-skeleton--card" />
                </main>
            </div>
        );
    }

    // Error state.
    if (error) {
        return (
            <div className="mt-page">
                <main className="mt-wrap mt-wrap--narrow">
                    <section className="mt-state">
                        <h2>Unable to load theatres</h2>
                        <p>{error}</p>

                        <div className="mt-state__actions">
                            <button
                                type="button"
                                className="mt-btn mt-btn--primary"
                                onClick={loadTheatres}
                            >
                                Try again
                            </button>

                            <button
                                type="button"
                                className="mt-btn mt-btn--ghost"
                                onClick={() => navigate("/movies")}
                            >
                                Back to movies
                            </button>
                        </div>
                    </section>
                </main>
            </div>
        );
    }

    return (
        <div className="mt-page">

            {/* Movie banner + details */}
            <header
                className={`mt-hero ${movie?.banner_url ? "mt-hero--banner" : ""}`}
                style={
                    movie?.banner_url
                        ? {
                              backgroundImage: `url(${JSON.stringify(
                                  movie.banner_url
                              )})`,
                          }
                        : undefined
                }
            >
                <div className="mt-wrap">

                    <Link
                        to={`/movies/${movieId}`}
                        className="mt-back"
                    >
                        ← Back to movie
                    </Link>

                    <span className="mt-eyebrow">
                        Book tickets
                    </span>

                    <h1>{movie?.title || "Movie"}</h1>

                    <div className="mt-movie-meta">
                        {genres.length > 0 && (
                            <span>{genres.join(", ")}</span>
                        )}

                        {duration && <span>{duration}</span>}

                        {movie?.certificate && (
                            <span className="mt-cert">
                                {movie.certificate}
                            </span>
                        )}

                        {movie?.release_date && (
                            <span>
                                {formatDate(movie.release_date)}
                            </span>
                        )}
                    </div>

                    {movie?.description && (
                        <p className="mt-description">
                            {movie.description}
                        </p>
                    )}
                </div>
            </header>

            <main className="mt-wrap mt-main">

                {theatres.length === 0 ? (
                    <section className="mt-state">
                        <h2>No shows scheduled yet</h2>

                        <p>
                            There are currently no theatres showing
                            this movie.
                        </p>

                        <div className="mt-state__actions">
                            <button
                                type="button"
                                className="mt-btn mt-btn--primary"
                                onClick={() => navigate("/movies")}
                            >
                                Browse movies
                            </button>
                        </div>
                    </section>
                ) : (
                    <>

                        {/* Search and dates */}
                        <section className="mt-controls">

                            <div className="mt-controls__top">
                                <div>
                                    <h2>
                                        Theatres showing this movie
                                    </h2>

                                    <p>
                                        Choose a theatre and showtime
                                    </p>
                                </div>

                                <input
                                    type="search"
                                    className="mt-search"
                                    placeholder="Search theatre or area"
                                    aria-label="Search theatre or area"
                                    value={search}
                                    onChange={(e) =>
                                        setSearch(e.target.value)
                                    }
                                />
                            </div>

                            {dates.length > 0 && (
                                <div
                                    className="mt-dates"
                                    role="tablist"
                                    aria-label="Choose a date"
                                >
                                    {dates.map((date) => (
                                        <button
                                            key={date}
                                            type="button"
                                            role="tab"
                                            aria-selected={
                                                activeDate === date
                                            }
                                            className={`mt-date ${
                                                activeDate === date
                                                    ? "is-active"
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                setSelectedDate(date)
                                            }
                                        >
                                            <span>
                                                {getDayLabel(date)}
                                            </span>

                                            <strong>
                                                {new Date(
                                                    `${date}T00:00:00`
                                                ).getDate()}
                                            </strong>

                                            <small>
                                                {new Date(
                                                    `${date}T00:00:00`
                                                ).toLocaleDateString(
                                                    "en-IN",
                                                    { month: "short" }
                                                )}
                                            </small>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </section>

                        {dates.length === 0 ? (
                            <section className="mt-state">
                                <h2>No showtimes available</h2>
                                <p>
                                    No showtimes have been scheduled
                                    for this movie yet.
                                </p>
                            </section>
                        ) : visibleTheatres.length === 0 ? (
                            <section className="mt-state">
                                <h2>No theatres found</h2>

                                <p>
                                    No theatres with shows match your
                                    search for this date.
                                </p>

                                <div className="mt-state__actions">
                                    <button
                                        type="button"
                                        className="mt-btn mt-btn--ghost"
                                        onClick={() => setSearch("")}
                                    >
                                        Clear search
                                    </button>
                                </div>
                            </section>
                        ) : (
                            <>

                                {/* Results summary */}
                                <div className="mt-summary">
                                    <span>
                                        <strong>
                                            {visibleTheatres.length}
                                        </strong>{" "}
                                        {visibleTheatres.length === 1
                                            ? "theatre"
                                            : "theatres"}{" "}
                                        · <strong>{showCount}</strong>{" "}
                                        {showCount === 1
                                            ? "show"
                                            : "shows"}
                                    </span>

                                    <span>
                                        {formatDate(activeDate)}
                                    </span>
                                </div>

                                {/* Status legend */}
                                <div
                                    className="mt-status-legend"
                                    aria-label="Show status"
                                >
                                    <span>
                                        <i className="mt-status-dot mt-status-dot--upcoming" />
                                        Upcoming · open for booking
                                    </span>

                                    <span>
                                        <i className="mt-status-dot mt-status-dot--running" />
                                        Running
                                    </span>

                                    <span>
                                        <i className="mt-status-dot mt-status-dot--completed" />
                                        Completed
                                    </span>
                                </div>

                                {/* Theatre list */}
                                <section className="mt-list">

                                    {visibleTheatres.map((theatre) => (
                                        <article
                                            className="mt-card"
                                            key={theatre.id}
                                        >

                                            {/* Theatre information */}
                                            <div className="mt-card__info">

                                                {theatre.city && (
                                                    <span className="mt-city">
                                                        {theatre.city}
                                                    </span>
                                                )}

                                                <h3>{theatre.name}</h3>

                                                <p className="mt-address">
                                                    {[
                                                        theatre.address,
                                                        theatre.city,
                                                        theatre.state,
                                                        theatre.pincode,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(", ")}
                                                </p>
                                            </div>

                                            {/* Shows grouped by language */}
                                            <div className="mt-card__shows">

                                                {groupByLanguage(
                                                    theatre.shows
                                                ).map(([language, shows]) => (
                                                    <div
                                                        className="mt-group"
                                                        key={language}
                                                    >

                                                        <span className="mt-group__label">
                                                            {language}
                                                        </span>

                                                        <div className="mt-times">

                                                            {shows.map((show) => {
                                                                const showStatus =
                                                                    getShowStatus(show);

                                                                const format = [
                                                                    show.screen_type,
                                                                    show.projection_format,
                                                                    show.projection_technology,
                                                                ]
                                                                    .filter(Boolean)
                                                                    .join(" · ");

                                                                const price =
                                                                    getStartingPrice(show);

                                                                return (
                                                                    <button
                                                                        type="button"
                                                                        className={`mt-time mt-time--${showStatus}`}
                                                                        key={show.id}
                                                                        onClick={() =>
                                                                            goToSeats(
                                                                                show.id
                                                                            )
                                                                        }
                                                                        disabled={
                                                                            showStatus !== "upcoming"
                                                                        }
                                                                        title={[
                                                                            getStatusLabel(showStatus),
                                                                            show.screen_name,
                                                                            format,
                                                                            show.sound_system,
                                                                        ]
                                                                            .filter(Boolean)
                                                                            .join(" · ")}
                                                                    >

                                                                        <strong>
                                                                            {formatTime(
                                                                                show.start_time
                                                                            )}
                                                                        </strong>

                                                                        <span className="mt-show-status">
                                                                            {getStatusLabel(
                                                                                showStatus
                                                                            )}
                                                                        </span>

                                                                        {show.screen_name && (
                                                                            <small>
                                                                                {show.screen_name}
                                                                            </small>
                                                                        )}

                                                                        {format && (
                                                                            <small>
                                                                                {format}
                                                                            </small>
                                                                        )}

                                                                        {show.sound_system && (
                                                                            <small>
                                                                                {show.sound_system}
                                                                            </small>
                                                                        )}

                                                                        {showStatus === "upcoming" &&
                                                                            price && (
                                                                                <em>
                                                                                    from{" "}
                                                                                    {formatPrice(
                                                                                        price
                                                                                    )}
                                                                                </em>
                                                                            )}

                                                                    </button>
                                                                );
                                                            })}

                                                        </div>
                                                    </div>
                                                ))}

                                            </div>
                                        </article>
                                    ))}

                                </section>
                            </>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}