// src/features/manager/pages/ManagerDashboard.jsx

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import managerApi from "../api/managerApi";
import "./ManagerDashboard.css";

// Status values used by your screens table
const SCREEN_ACTIVE = "active";
const SCREEN_INACTIVE = "inactive";

/* Helpers (work with snake_case or camelCase) */

const asList = (response) => (Array.isArray(response?.data) ? response.data : []);

const errorText = (err, fallback) =>
    err?.response?.data?.error?.message || err?.response?.data?.message || fallback;

const statusKey = (value) => String(value || "unknown").toLowerCase();

const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

const formatTime = (value) => {
    if (!value) return "";
    const text = String(value);

    // "18:30:00" -> "18:30"
    if (/^\d{2}:\d{2}/.test(text)) return text.slice(0, 5);

    const date = new Date(text);
    if (Number.isNaN(date.getTime())) return text;

    return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
};

const showDate = (show) => show.show_date || show.showDate || show.date || show.start_time || show.startTime;
const showTime = (show) => show.start_time || show.startTime || show.show_time || show.showTime;
const showMovie = (show) => show.movie_title || show.movieTitle || show.movie?.title || show.title || "Untitled show";
const showScreen = (show) => show.screen_name || show.screenName || show.screen?.name || "";
const screenName = (screen) => screen.name || screen.screen_name || `Screen ${screen.id}`;
const screenFormat = (screen) => screen.screen_type || screen.screenType || screen.format || screen.sound_system || "";
const screenSeats = (screen) => screen.total_seats ?? screen.totalSeats ?? screen.capacity ?? null;

// "YYYY-MM-DD" in local time (toISOString would give the UTC date)
const localDay = (offset = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString("en-CA");
};

const theatreAddress = (t) =>
    [
        t.address || t.address_line1 || t.addressLine1,
        t.city,
        t.state,
        t.pincode || t.postal_code || t.zip_code,
    ]
        .filter(Boolean)
        .join(", ");

const StatusBadge = ({ value }) => (
    <span className={`md-badge md-badge-${statusKey(value)}`}>{String(value || "Unknown")}</span>
);

const ManagerDashboard = () => {
    const params = useParams();

    // The theatre comes from the server, which reads it from the access token
    const [theatre, setTheatre] = useState(null);
    const [resolving, setResolving] = useState(true);

    // URL id (if present) wins, otherwise the token's theatre
    const theatreId = params.theatreId || theatre?.id || null;

    useEffect(() => {
        let cancelled = false;

        const loadTheatre = async () => {
            try {
                const response = await managerApi.getMyTheatre();
                if (!cancelled) setTheatre(response?.data || null);
            } catch {
                if (!cancelled) setTheatre(null);
            } finally {
                if (!cancelled) setResolving(false);
            }
        };

        loadTheatre();

        return () => {
            cancelled = true;
        };
    }, []);

    const [screens, setScreens] = useState([]);
    const [shows, setShows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [tab, setTab] = useState("screens");
    const [search, setSearch] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [dateFilter, setDateFilter] = useState(""); // "" = all dates

    const base = `/manager/theatres/${theatreId}`;

    const loadData = useCallback(async () => {
        if (!theatreId) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const [screensRes, showsRes] = await Promise.all([
                managerApi.getScreensByTheatreId(theatreId),
                managerApi.getAllShows(theatreId),
            ]);

            setScreens(asList(screensRes));
            setShows(asList(showsRes));
        } catch (err) {
            setError(errorText(err, "Unable to load your dashboard."));
        } finally {
            setLoading(false);
        }
    }, [theatreId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    /* Derived stats */

    const stats = useMemo(() => {
        const activeScreens = screens.filter((s) => statusKey(s.status) === SCREEN_ACTIVE).length;

        const totalSeats = screens.reduce((sum, s) => sum + (Number(screenSeats(s)) || 0), 0);

        const today = localDay();
        const upcoming = shows.filter((show) => {
            const d = String(showDate(show) || "").slice(0, 10);
            return d && d >= today;
        }).length;

        return { activeScreens, totalSeats, upcoming };
    }, [screens, shows]);

    /* Filtered lists */

    const query = search.toLowerCase().trim();

    const filteredScreens = useMemo(
        () =>
            screens.filter(
                (s) =>
                    !query ||
                    screenName(s).toLowerCase().includes(query) ||
                    screenFormat(s).toLowerCase().includes(query)
            ),
        [screens, query]
    );

    const filteredShows = useMemo(
        () =>
            shows
                .filter(
                    (s) =>
                        (!dateFilter || String(showDate(s)).slice(0, 10) === dateFilter) &&
                        (!query ||
                            showMovie(s).toLowerCase().includes(query) ||
                            showScreen(s).toLowerCase().includes(query))
                )
                // newest first
                .sort((a, b) => String(showDate(b)).localeCompare(String(showDate(a)))),
        [shows, query, dateFilter]
    );

    /* Actions */

    const runAction = async (id, action, failText) => {
        try {
            setBusyId(id);
            setError("");
            await action();
            await loadData();
        } catch (err) {
            setError(errorText(err, failText));
        } finally {
            setBusyId(null);
        }
    };

    const toggleScreen = (screen) => {
        const next = statusKey(screen.status) === SCREEN_ACTIVE ? SCREEN_INACTIVE : SCREEN_ACTIVE;

        runAction(
            `screen-${screen.id}`,
            () => managerApi.updateScreenStatus(theatreId, screen.id, next),
            "Unable to update the screen status."
        );
    };

    const removeScreen = (screen) => {
        if (!window.confirm(`Delete "${screenName(screen)}"? This cannot be undone.`)) return;

        runAction(
            `screen-${screen.id}`,
            () => managerApi.deleteScreen(theatreId, screen.id),
            "Unable to delete the screen."
        );
    };

    const removeShow = (show) => {
        if (!window.confirm(`Delete the show "${showMovie(show)}"? This cannot be undone.`)) return;

        runAction(
            `show-${show.id}`,
            () => managerApi.deleteShow(theatreId, show.id),
            "Unable to delete the show."
        );
    };

    if (resolving) {
        return (
            <div className="md-page">
                <div className="md-skeleton-list">
                    {[1, 2, 3].map((i) => (
                        <div className="md-skeleton" key={i} />
                    ))}
                </div>
            </div>
        );
    }

    if (!theatreId) {
        return (
            <div className="md-page">
                <div className="md-card md-empty">
                    <div className="md-empty-icon">▣</div>
                    <h3>No theatre assigned</h3>
                    <p>We couldn't find a theatre linked to your account. Please contact the admin to assign one.</p>
                </div>
            </div>
        );
    }

    const stat = (label, value, hint) => (
        <div className="md-stat">
            <span className="md-stat-label">{label}</span>
            <strong className="md-stat-value">{loading ? "–" : value}</strong>
            <span className="md-stat-hint">{hint}</span>
        </div>
    );

    return (
        <div className="md-page">
            {/* Header */}
            <div className="md-header">
                <div>
                    <span className="md-eyebrow">Manager console</span>
                    <h1 className="md-title">Theatre overview</h1>
                    <p className="md-subtitle">Monitor your screens and showtimes at a glance.</p>
                </div>

                <div className="md-header-actions">
                    <button className="md-btn md-btn-secondary" onClick={loadData} disabled={loading}>
                        ↻ Refresh
                    </button>

                    <Link to="/manager/shows" className="md-btn md-btn-primary">
                        + Schedule show
                    </Link>
                </div>
            </div>

            {error && (
                <div className="md-alert" role="alert">
                    {error}
                </div>
            )}

            {/* Theatre information */}
            {theatre && (
                <section className="md-theatre">
                    <div className="md-theatre-main">
                        <div className="md-theatre-icon">{(theatre.name || "T").charAt(0).toUpperCase()}</div>

                        <div className="md-theatre-text">
                            <div className="md-theatre-title-row">
                                <h2>{theatre.name || "Your theatre"}</h2>
                                {theatre.status && <StatusBadge value={theatre.status} />}
                            </div>

                            <p className="md-theatre-address">
                                {theatreAddress(theatre) || "Address not available"}
                            </p>
                        </div>
                    </div>

                    <div className="md-theatre-meta">
                        {[
                            ["Theatre ID", theatre.id != null && `#${theatre.id}`],
                            ["Phone", theatre.phone || theatre.contact_number || theatre.contactNumber],
                            ["Email", theatre.email || theatre.contact_email || theatre.contactEmail],
                            ["Screens", loading ? null : screens.length],
                        ]
                            .filter(([, value]) => value !== null && value !== undefined && value !== false && value !== "")
                            .map(([label, value]) => (
                                <div className="md-theatre-item" key={label}>
                                    <span>{label}</span>
                                    <strong>{value}</strong>
                                </div>
                            ))}
                    </div>
                </section>
            )}

            {/* Stats */}
            <div className="md-stats">
                {stat("Screens", screens.length, `${stats.activeScreens} active`)}
                {stat("Total seats", stats.totalSeats.toLocaleString(), "Across all screens")}
                {stat("Shows", shows.length, "All scheduled shows")}
                {stat("Upcoming", stats.upcoming, "From today onwards")}
            </div>

            {/* Panel */}
            <section className="md-card md-panel">
                <div className="md-panel-head">
                    <div className="md-tabs" role="tablist">
                        {[["screens", "Screens", screens.length], ["shows", "Shows", shows.length]].map(
                            ([key, label, count]) => (
                                <button
                                    key={key}
                                    role="tab"
                                    aria-selected={tab === key}
                                    className={`md-tab ${tab === key ? "is-active" : ""}`}
                                    onClick={() => setTab(key)}
                                >
                                    {label} <span className="md-tab-count">{count}</span>
                                </button>
                            )
                        )}
                    </div>

                    <div className="md-panel-tools">
                        <div className="md-search">
                            <span>⌕</span>
                            <input
                                placeholder={tab === "screens" ? "Search screens" : "Search shows"}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        {tab === "screens" && (
                            <Link to="/manager/screens" className="md-btn md-btn-secondary md-btn-sm">
                                + Add screen
                            </Link>
                        )}
                    </div>
                </div>

                {loading && (
                    <div className="md-skeleton-list">
                        {[1, 2, 3, 4].map((i) => (
                            <div className="md-skeleton" key={i} />
                        ))}
                    </div>
                )}

                {/* Screens */}
                {!loading && tab === "screens" &&
                    (filteredScreens.length === 0 ? (
                        <div className="md-empty">
                            <div className="md-empty-icon">▣</div>
                            <h3>No screens found</h3>
                            <p>
                                {screens.length === 0
                                    ? "Add your first screen to start scheduling shows."
                                    : "No screens match your search."}
                            </p>
                        </div>
                    ) : (
                        <div className="md-screen-grid">
                            {filteredScreens.map((screen) => {
                                const busy = busyId === `screen-${screen.id}`;
                                const seats = screenSeats(screen);
                                const format = screenFormat(screen);
                                const isActive = statusKey(screen.status) === SCREEN_ACTIVE;

                                return (
                                    <article className="md-screen" key={screen.id}>
                                        <div className="md-screen-top">
                                            <div className="md-screen-icon">
                                                {screenName(screen).charAt(0).toUpperCase()}
                                            </div>
                                            <StatusBadge value={screen.status} />
                                        </div>

                                        <h3 className="md-screen-name">{screenName(screen)}</h3>

                                        <p className="md-screen-meta">
                                            {[format, seats != null && `${seats} seats`]
                                                .filter(Boolean)
                                                .join("  •  ") || "No details yet"}
                                        </p>

                                        <div className="md-row-actions">
                                            <Link
                                                to={`${base}/screens/${screen.id}`}
                                                className="md-btn md-btn-secondary md-btn-sm"
                                            >
                                                Manage
                                            </Link>
                                            <button
                                                className="md-btn md-btn-secondary md-btn-sm"
                                                onClick={() => toggleScreen(screen)}
                                                disabled={busy}
                                            >
                                                {busy ? "..." : isActive ? "Deactivate" : "Activate"}
                                            </button>
                                            <button
                                                className="md-btn md-btn-danger md-btn-sm"
                                                onClick={() => removeScreen(screen)}
                                                disabled={busy}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    ))}

                {/* Date filter */}
                {!loading && tab === "shows" && (
                    <div className="md-datebar">
                        {[["All", ""], ["Today", localDay()], ["Tomorrow", localDay(1)]].map(([label, value]) => (
                            <button
                                key={label}
                                className={`md-btn md-btn-sm ${dateFilter === value ? "md-btn-primary" : "md-btn-secondary"}`}
                                aria-pressed={dateFilter === value}
                                onClick={() => setDateFilter(value)}
                            >
                                {label}
                            </button>
                        ))}
                        <input
                            type="date"
                            aria-label="Filter shows by date"
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                        />
                        <span>{filteredShows.length} shows</span>
                    </div>
                )}

                {/* Shows */}
                {!loading && tab === "shows" &&
                    (filteredShows.length === 0 ? (
                        <div className="md-empty">
                            <div className="md-empty-icon">▣</div>
                            <h3>No shows found</h3>
                            <p>
                                {shows.length === 0
                                    ? "Schedule a show to start selling tickets."
                                    : dateFilter
                                      ? "No shows match this date. Pick another date or choose All."
                                      : "No shows match your search."}
                            </p>
                        </div>
                    ) : (
                        <div className="md-table-wrap">
                            <table className="md-table">
                                <thead>
                                    <tr>
                                        <th>Movie</th>
                                        <th>Screen</th>
                                        <th>Date</th>
                                        <th>Time</th>
                                        <th>Status</th>
                                        <th aria-label="Actions" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredShows.map((show) => {
                                        const busy = busyId === `show-${show.id}`;

                                        return (
                                            <tr key={show.id}>
                                                <td className="md-cell-strong">{showMovie(show)}</td>
                                                <td>{showScreen(show) || "—"}</td>
                                                <td>{formatDate(showDate(show))}</td>
                                                <td>{formatTime(showTime(show)) || "—"}</td>
                                                <td><StatusBadge value={show.status} /></td>
                                                <td>
                                                    <div className="md-row-actions md-row-actions-end">
                                                        <Link
                                                            to={`${base}/shows/${show.id}`}
                                                            className="md-btn md-btn-secondary md-btn-sm"
                                                        >
                                                            View
                                                        </Link>
                                                        <button
                                                            className="md-btn md-btn-danger md-btn-sm"
                                                            onClick={() => removeShow(show)}
                                                            disabled={busy}
                                                        >
                                                            {busy ? "..." : "Delete"}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ))}
            </section>
        </div>
    );
};

export default ManagerDashboard;