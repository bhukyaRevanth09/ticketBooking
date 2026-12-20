
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import adminApi from "../../api/adminApi";
import {
    MovieImage,
    formatDuration,
    getPoster,
    splitGenres,
} from "./MovieShared";
import "./MoviePages.css";

const STATUS_LABEL = {
    upcoming: "Upcoming",
    released: "Now showing",
    inactive: "Stopped",
};

const pad = (n) => String(n).padStart(2, "0");

// Any date value -> "YYYY-MM-DD" in the browser's local time
const toInputDate = (value) => {
    if (!value) return "";

    const d = new Date(value);

    if (Number.isNaN(d.getTime())) return "";

    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const formatDate = (value) => {
    if (!value) return "";

    const d = new Date(value);

    if (Number.isNaN(d.getTime())) return "";

    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

// "Telugu,Tamil/English" -> ["Telugu", "Tamil", "English"]
const splitLanguages = (language) => {
    if (!language) return [];

    const list = Array.isArray(language)
        ? language
        : String(language).split(/[,/|&]+/);

    return list.map((l) => String(l).trim()).filter(Boolean);
};

// Last day a movie runs: release date + run_days - 1
const runEndText = (movie) => {
    if (!movie.run_days || !movie.release_date) return "";

    const d = new Date(movie.release_date);

    if (Number.isNaN(d.getTime())) return "";

    d.setDate(d.getDate() + Number(movie.run_days) - 1);

    return formatDate(d);
};

const getErrorMessage = (err, fallback) =>
    err?.response?.data?.error?.message || fallback;

const AdminMovies = () => {
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [search, setSearch] = useState("");
    const [language, setLanguage] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");

    // Manage status dialog
    const [managing, setManaging] = useState(null);
    const [mode, setMode] = useState("schedule"); // schedule | now | stop
    const [releaseDate, setReleaseDate] = useState("");
    const [reason, setReason] = useState("");
    const [saving, setSaving] = useState(false);
    const [dialogError, setDialogError] = useState("");

    // Run period: "forever" = until super admin stops it
    // "days" = fixed number of days
    const [runMode, setRunMode] = useState("forever");
    const [runDays, setRunDays] = useState("28");

    const today = toInputDate(new Date());

    const loadMovies = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await adminApi.getAllMovies();

            setMovies(
                Array.isArray(response?.data) ? response.data : []
            );
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load movies."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadMovies();
    }, []);

    // One entry per language, even if a movie has several
    const languages = useMemo(
        () =>
            [
                ...new Set(
                    movies.flatMap((m) => splitLanguages(m.language))
                ),
            ].sort(),
        [movies]
    );

    const filteredMovies = useMemo(() => {
        const value = search.toLowerCase().trim();

        return movies.filter((movie) => {
            const matchesSearch =
                !value ||
                movie.title?.toLowerCase().includes(value) ||
                movie.language?.toLowerCase().includes(value) ||
                movie.genre?.toLowerCase().includes(value);

            const matchesLanguage =
                language === "all" ||
                splitLanguages(movie.language).includes(language);

            const matchesStatus =
                statusFilter === "all" || movie.status === statusFilter;

            return matchesSearch && matchesLanguage && matchesStatus;
        });
    }, [movies, search, language, statusFilter]);

    /* ---------- Manage status ---------- */

    const openManage = (movie) => {
        const current = toInputDate(movie.release_date);

        setManaging(movie);
        setMode("schedule");

        // Keep current date if it is still in the future,
        // otherwise start from today
        setReleaseDate(current && current >= today ? current : today);

        setReason("");
        setDialogError("");

        setRunMode(movie.run_days ? "days" : "forever");
        setRunDays(movie.run_days ? String(movie.run_days) : "28");
    };

    const closeManage = () => {
        if (saving) return;

        setManaging(null);
    };

    const runDaysNumber = Number(runDays);

    const runValid =
        runMode === "forever" ||
        (Number.isInteger(runDaysNumber) &&
            runDaysNumber >= 1 &&
            runDaysNumber <= 3650);

    const canSubmit =
        !saving &&
        ((mode === "schedule" && Boolean(releaseDate) && runValid) ||
            (mode === "now" && runValid) ||
            (mode === "run" && runValid) ||
            (mode === "stop" && Boolean(reason.trim())));

    const handleSubmit = async () => {
        if (!canSubmit) return;

        const run_days = runMode === "days" ? runDaysNumber : null;

        const payload =
            mode === "schedule"
                ? {
                      action: "schedule",
                      release_date: releaseDate,
                      run_days,
                  }
                : mode === "now"
                ? {
                      action: "release_now",
                      run_days,
                  }
                : mode === "run"
                ? {
                      action: "run_period",
                      run_days,
                  }
                : {
                      action: "stop",
                      reason: reason.trim(),
                  };

        try {
            setSaving(true);
            setDialogError("");
            setNotice("");

            await adminApi.updateMovieStatus(managing.id, payload);

            if (mode === "schedule") {
                setNotice(
                    releaseDate <= today
                        ? `"${managing.title}" is now showing.`
                        : `"${managing.title}" will be released on ${formatDate(releaseDate)}.`
                );
            } else if (mode === "now") {
                setNotice(`"${managing.title}" is now showing.`);
            } else if (mode === "run") {
                setNotice(
                    runMode === "days"
                        ? `"${managing.title}" will run for ${runDaysNumber} days from its release date.`
                        : `"${managing.title}" will run until you stop it.`
                );
            } else {
                setNotice(
                    `"${managing.title}" has been stopped and its upcoming shows were cancelled.`
                );
            }

            setManaging(null);

            await loadMovies();
        } catch (err) {
            setDialogError(
                getErrorMessage(err, "Unable to update the movie status.")
            );
        } finally {
            setSaving(false);
        }
    };

    // Options shown in the dialog depend on the movie's current status
    const options = managing
        ? [
              {
                  key: "schedule",
                  title:
                      managing.status === "inactive"
                          ? "Re-release on a date"
                          : "Release on a date",
                  help: "Shown as Upcoming until that date, then goes live automatically.",
              },
              ...(managing.status !== "released"
                  ? [
                        {
                            key: "now",
                            title: "Release now",
                            help: "Starts showing immediately.",
                        },
                    ]
                  : []),
              ...(managing.status !== "inactive"
                  ? [
                        {
                            key: "run",
                            title: "Change run period",
                            help: "Run for a fixed number of days, or until you stop it.",
                        },
                    ]
                  : []),
              ...(managing.status !== "inactive"
                  ? [
                        {
                            key: "stop",
                            title: "Stop movie",
                            help: "Legal or other issue. Hides the movie and cancels its upcoming shows.",
                        },
                    ]
                  : []),
          ]
        : [];

    return (
        <div className="mv-page">

            {/* Page header */}
            <div className="mv-header">
                <div>
                    <h1 className="mv-title">Movies</h1>

                    <p className="mv-subtitle">
                        Manage the movie catalogue available across Bookora.
                        Movies move from Upcoming to Now showing automatically on
                        their release date.
                    </p>
                </div>

                <div className="mv-header-actions">
                    <Link
                        to="/admin/movies/create"
                        className="mv-btn mv-btn-primary"
                    >
                        + Add movie
                    </Link>
                </div>
            </div>

            {/* Search and filters */}
            <div className="mv-toolbar">
                <div className="mv-search">
                    <span>⌕</span>

                    <input
                        placeholder="Search by title, genre or language"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    className="mv-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    aria-label="Filter by language"
                >
                    <option value="all">All languages</option>

                    {languages.map((item) => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </select>

                <select
                    className="mv-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                >
                    <option value="all">All statuses</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="released">Now showing</option>
                    <option value="inactive">Stopped</option>
                </select>

                <button
                    className="mv-btn mv-btn-secondary"
                    onClick={loadMovies}
                    disabled={loading}
                >
                    ↻ Refresh
                </button>
            </div>

            {/* Error message */}
            {error && (
                <div className="mv-alert" role="alert">
                    {error}
                </div>
            )}

            {/* Success message */}
            {notice && (
                <div className="mv-notice" role="status">
                    {notice}
                </div>
            )}

            {/* Movie count */}
            {!loading && movies.length > 0 && (
                <div className="mv-count">
                    Showing {filteredMovies.length} of {movies.length} movies
                </div>
            )}

            {/* Movie list */}
            {loading ? (
                <div className="mv-grid">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                        <div className="mv-skeleton" key={item} />
                    ))}
                </div>
            ) : filteredMovies.length === 0 ? (
                <div className="mv-card">
                    <div className="mv-empty">
                        <div className="mv-empty-icon">▣</div>

                        <h3>No movies found</h3>

                        <p>
                            {movies.length === 0
                                ? "Your catalogue is empty. Add your first movie to get started."
                                : "No movies match your search or filter. Try different keywords."}
                        </p>

                        {movies.length === 0 && (
                            <Link
                                to="/admin/movies/create"
                                className="mv-btn mv-btn-primary"
                            >
                                Add movie
                            </Link>
                        )}
                    </div>
                </div>
            ) : (
                <div className="mv-grid">
                    {filteredMovies.map((movie) => {
                        const genres = splitGenres(movie.genre).slice(0, 2);
                        const isStopped = movie.status === "inactive";

                        const meta = [
                            splitLanguages(movie.language).join(", "),
                            movie.duration && formatDuration(movie.duration),
                            movie.certificate,
                        ]
                            .filter(Boolean)
                            .join("  •  ");

                        const dateText = formatDate(movie.release_date);

                        return (
                            <article
                                className={`mv-movie ${isStopped ? "mv-movie--stopped" : ""}`}
                                key={movie.id}
                            >
                                <Link
                                    to={`/admin/movies/${movie.id}`}
                                    className="mv-poster"
                                    aria-label={`View ${movie.title}`}
                                >
                                    <MovieImage
                                        src={getPoster(movie)}
                                        alt={`${movie.title} poster`}
                                        label={
                                            movie.title?.charAt(0)?.toUpperCase() || "M"
                                        }
                                    />

                                    <span
                                        className={`mv-status mv-status--${movie.status}`}
                                    >
                                        {STATUS_LABEL[movie.status] || movie.status}
                                    </span>
                                </Link>

                                <div className="mv-movie-body">
                                    <h3 className="mv-movie-title">
                                        {movie.title}
                                    </h3>

                                    <p className="mv-movie-meta">
                                        {meta || "No details yet"}
                                    </p>

                                    {dateText && (
                                        <p className="mv-release-date">
                                            {movie.status === "upcoming"
                                                ? `Releases ${dateText}`
                                                : `Release date: ${dateText}`}
                                        </p>
                                    )}

                                    {!isStopped && (
                                        <p className="mv-run-line">
                                            {movie.run_days
                                                ? `Runs ${movie.run_days} days${
                                                      runEndText(movie)
                                                          ? ` · until ${runEndText(movie)}`
                                                          : ""
                                                  }`
                                                : "Runs until stopped"}
                                        </p>
                                    )}

                                    {isStopped && movie.status_reason && (
                                        <p className="mv-stop-reason">
                                            Reason: {movie.status_reason}
                                        </p>
                                    )}

                                    {genres.length > 0 && (
                                        <div className="mv-chips">
                                            {genres.map((genre) => (
                                                <span
                                                    className="mv-chip"
                                                    key={genre}
                                                >
                                                    {genre}
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    {/* Movie actions  */}
                                    <div className="mv-movie-actions">
                                        <Link
                                            to={`/admin/movies/${movie.id}`}
                                            className="mv-btn mv-btn-secondary mv-btn-sm"
                                        >
                                            View
                                        </Link>

                                        <Link
                                            to={`/admin/movies/${movie.id}/edit`}
                                            className="mv-btn mv-btn-secondary mv-btn-sm"
                                        >
                                            Edit
                                        </Link>

                                        <button
                                            className="mv-btn mv-btn-warning mv-btn-sm"
                                            onClick={() => openManage(movie)}
                                        >
                                            Manage status
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Manage status dialog */}
            {managing && (
                <div
                    className="mv-modal-backdrop"
                    onClick={closeManage}
                    role="presentation"
                >
                    <div
                        className="mv-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="mv-manage-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 id="mv-manage-title">
                            Manage “{managing.title}”
                        </h3>

                        <p className="mv-modal-current">
                            Current status:{" "}
                            <span
                                className={`mv-status-inline mv-status-inline--${managing.status}`}
                            >
                                {STATUS_LABEL[managing.status] || managing.status}
                            </span>

                            {managing.release_date && (
                                <> · Release date {formatDate(managing.release_date)}</>
                            )}
                        </p>

                        <div
                            className="mv-options"
                            role="radiogroup"
                            aria-label="Status action"
                        >
                            {options.map((option) => (
                                <label
                                    key={option.key}
                                    className={`mv-option ${mode === option.key ? "mv-option--on" : ""} ${
                                        option.key === "stop"
                                            ? "mv-option--danger"
                                            : ""
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="status-action"
                                        value={option.key}
                                        checked={mode === option.key}
                                        onChange={() => {
                                            setMode(option.key);
                                            setDialogError("");
                                        }}
                                    />

                                    <span>
                                        <strong>{option.title}</strong>
                                        <small>{option.help}</small>
                                    </span>
                                </label>
                            ))}
                        </div>

                        {/* Release date */}
                        {mode === "schedule" && (
                            <div className="mv-modal-field">
                                <label
                                    className="mv-modal-label"
                                    htmlFor="mv-release-date"
                                >
                                    Release date
                                </label>

                                <input
                                    id="mv-release-date"
                                    className="mv-modal-input"
                                    type="date"
                                    min={today}
                                    value={releaseDate}
                                    onChange={(e) =>
                                        setReleaseDate(e.target.value)
                                    }
                                />

                                <span className="mv-hint">
                                    {releaseDate && releaseDate <= today
                                        ? "Today's date releases the movie immediately."
                                        : "The movie goes live automatically on this date."}
                                </span>
                            </div>
                        )}

                        {/* Run period */}
                        {mode !== "stop" && (
                            <div className="mv-modal-field mv-run">
                                <span className="mv-modal-label">
                                    Run period
                                </span>

                                <label className="mv-run-choice">
                                    <input
                                        type="radio"
                                        name="run-mode"
                                        checked={runMode === "forever"}
                                        onChange={() => setRunMode("forever")}
                                    />
                                    Until I stop it
                                </label>

                                <label className="mv-run-choice">
                                    <input
                                        type="radio"
                                        name="run-mode"
                                        checked={runMode === "days"}
                                        onChange={() => setRunMode("days")}
                                    />
                                    Fixed number of days

                                    <input
                                        type="number"
                                        className="mv-run-days"
                                        min="1"
                                        max="3650"
                                        value={runDays}
                                        disabled={runMode !== "days"}
                                        onChange={(e) =>
                                            setRunDays(e.target.value)
                                        }
                                        aria-label="Number of days"
                                    />

                                    days
                                </label>

                                <span className="mv-hint">
                                    {runMode === "days"
                                        ? "4 weeks = 28 days. After this period the movie is archived automatically, once its last show ends."
                                        : "The movie stays active until you stop it."}
                                </span>
                            </div>
                        )}

                        {/* Stop movie */}
                        {mode === "stop" && (
                            <div className="mv-modal-field">
                                <p className="mv-modal-warning">
                                    The movie will be hidden from customers and managers,
                                    and all upcoming and running shows for it will be
                                    cancelled.
                                </p>

                                <label
                                    className="mv-modal-label"
                                    htmlFor="mv-stop-reason"
                                >
                                    Reason (required)
                                </label>

                                <textarea
                                    id="mv-stop-reason"
                                    className="mv-modal-textarea"
                                    rows={3}
                                    maxLength={255}
                                    placeholder="e.g. Legal notice received"
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                />
                            </div>
                        )}

                        {/* Dialog error */}
                        {dialogError && (
                            <div
                                className="mv-alert mv-alert--modal"
                                role="alert"
                            >
                                {dialogError}
                            </div>
                        )}

                        {/* Dialog actions */}
                        <div className="mv-modal-actions">
                            <button
                                className="mv-btn mv-btn-secondary"
                                onClick={closeManage}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                className={`mv-btn ${
                                    mode === "stop"
                                        ? "mv-btn-danger"
                                        : "mv-btn-primary"
                                }`}
                                onClick={handleSubmit}
                                disabled={!canSubmit}
                            >
                                {saving
                                    ? "Saving..."
                                    : mode === "stop"
                                    ? "Stop movie"
                                    : mode === "now"
                                    ? "Release now"
                                    : mode === "run"
                                    ? "Save run period"
                                    : "Save release date"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminMovies;
