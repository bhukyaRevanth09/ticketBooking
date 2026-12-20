import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import adminApi from "../../api/adminApi";
import {
    MovieImage,
    formatDate,
    formatDuration,
    getBanner,
    getPoster,
    splitGenres,
} from "./MovieShared";
import "./MoviePages.css";

const MovieDetails = () => {
    const { movieId } = useParams();
    const navigate = useNavigate();

    const [movie, setMovie] = useState(null);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadMovie = async () => {
            try {
                const response = await adminApi.getMovieById(movieId);

                setMovie(response?.data || null);
            } catch (err) {
                setError(
                    err?.response?.data?.error?.message ||
                    "Unable to load movie."
                );
            } finally {
                setLoading(false);
            }
        };

        loadMovie();
    }, [movieId]);

    const handleDelete = async () => {
        if (!movie) return;

        if (
            !window.confirm(
                `Delete "${movie.title}"? This action cannot be undone.`
            )
        ) {
            return;
        }

        try {
            setDeleting(true);
            setError("");

            await adminApi.deleteMovie(movie.id);

            navigate("/admin/movies");
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to delete movie."
            );
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="mv-page">
                <div className="mv-skeleton-block" />
            </div>
        );
    }

    if (!movie) {
        return (
            <div className="mv-page mv-narrow">
                {error && (
                    <div className="mv-alert" role="alert">
                        {error}
                    </div>
                )}

                <div className="mv-card">
                    <div className="mv-empty">
                        <div className="mv-empty-icon">▣</div>

                        <h3>Movie not found</h3>

                        <p>
                            This movie may have been removed, or the link is
                            incorrect.
                        </p>

                        <Link to="/admin/movies" className="mv-btn mv-btn-primary">
                            Back to movies
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const initial = movie.title?.charAt(0)?.toUpperCase() || "M";
    const genres = splitGenres(movie.genre);
    const year = movie.release_date
        ? new Date(movie.release_date).getFullYear()
        : null;

    return (
        <div className="mv-page">

            <div className="mv-header">
                <div>
                    <Link to="/admin/movies" className="mv-crumb">
                        ← Movies
                    </Link>

                    <p className="mv-subtitle" style={{ margin: 0 }}>
                        Movie ID #{movie.id}
                    </p>
                </div>

                <div className="mv-header-actions">
                    <Link
                        to={`/admin/movies/${movie.id}/edit`}
                        className="mv-btn mv-btn-primary"
                    >
                        Edit movie
                    </Link>

                    <button
                        className="mv-btn mv-btn-danger"
                        onClick={handleDelete}
                        disabled={deleting}
                    >
                        {deleting ? "Deleting..." : "Delete"}
                    </button>
                </div>
            </div>

            {error && (
                <div className="mv-alert" role="alert">
                    {error}
                </div>
            )}

            <section className="mv-hero">
                <div className="mv-banner">
                    <MovieImage
                        src={getBanner(movie) || ""}
                        alt=""
                        label={initial}
                    />
                </div>

                <div className="mv-hero-inner">
                    <div className="mv-poster-lg">
                        <MovieImage
                            src={getPoster(movie)}
                            alt={`${movie.title} poster`}
                            label={initial}
                        />
                    </div>

                    <div className="mv-hero-info">
                        <h2>{movie.title}</h2>

                        <div className="mv-facts">
                            {movie.certificate && (
                                <span className="mv-fact">{movie.certificate}</span>
                            )}

                            {year && <span className="mv-fact">{year}</span>}

                            {movie.duration && (
                                <span className="mv-fact">
                                    {formatDuration(movie.duration)}
                                </span>
                            )}

                            {movie.language && (
                                <span className="mv-fact">{movie.language}</span>
                            )}
                        </div>

                        {genres.length > 0 && (
                            <div className="mv-chips">
                                {genres.map((genre) => (
                                    <span className="mv-chip" key={genre}>
                                        {genre}
                                    </span>
                                ))}
                            </div>
                        )}

                        <p className="mv-hero-desc">
                            {movie.description || "No description available."}
                        </p>
                    </div>
                </div>
            </section>

            <section className="mv-card mv-details-card">
                <div className="mv-section-head">
                    <h2>Movie details</h2>
                    <p>Catalogue information for this movie.</p>
                </div>

                <div className="mv-detail-grid">

                    <div className="mv-detail-item">
                        <span>Language</span>
                        <strong>{movie.language || "—"}</strong>
                    </div>

                    <div className="mv-detail-item">
                        <span>Genre</span>
                        <strong>{movie.genre || "—"}</strong>
                    </div>

                    <div className="mv-detail-item">
                        <span>Duration</span>
                        <strong>
                            {movie.duration
                                ? `${movie.duration} minutes (${formatDuration(movie.duration)})`
                                : "—"}
                        </strong>
                    </div>

                    <div className="mv-detail-item">
                        <span>Certificate</span>
                        <strong>{movie.certificate || "—"}</strong>
                    </div>

                    <div className="mv-detail-item">
                        <span>Release date</span>
                        <strong>{formatDate(movie.release_date)}</strong>
                    </div>

                    <div className="mv-detail-item">
                        <span>Movie ID</span>
                        <strong>#{movie.id}</strong>
                    </div>

                </div>
            </section>
        </div>
    );
};

export default MovieDetails;