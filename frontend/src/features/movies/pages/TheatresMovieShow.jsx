import { useEffect, useState } from "react";
import { MdOutlineDateRange } from "react-icons/md";
import {
    Link,
    useNavigate,
    useParams
} from "react-router-dom";

import movieApi from "../api/movieApi";

import "./MovieDetails.css";


/* ---------------- helpers ---------------- */

const splitList = (value) => {

    if (!value) return [];

    const list = Array.isArray(value)
        ? value
        : String(value).split(/[,/|&]+/);

    return list
        .map((item) => String(item).trim())
        .filter(Boolean);
};


const formatDate = (value) => {

    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};


const formatDuration = (minutes) => {

    const total = Number(minutes);

    if (!total || total < 1) return "";

    const hours = Math.floor(total / 60);
    const mins = total % 60;

    if (!hours) return `${mins}m`;

    return mins ? `${hours}h ${mins}m` : `${hours}h`;
};


// whole days from today until the date (0 = today, negative = past)
const daysUntil = (value) => {

    const target = new Date(value);

    if (Number.isNaN(target.getTime())) return null;

    const today = new Date();

    const a = new Date(
        target.getFullYear(),
        target.getMonth(),
        target.getDate()
    );

    const b = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    return Math.round((a - b) / 86400000);
};


// last day of the run = release date + run_days - 1
const getRunEnd = (movie) => {

    if (!movie.run_days || !movie.release_date) return "";

    const date = new Date(movie.release_date);

    if (Number.isNaN(date.getTime())) return "";

    date.setDate(date.getDate() + Number(movie.run_days) - 1);

    return formatDate(date);
};


// youtube.com/watch?v=ID | youtu.be/ID | youtube.com/embed/ID
const getYouTubeId = (url) => {

    if (!url) return "";

    const match = String(url).match(
        /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/
    );

    return match ? match[1] : "";
};


const STATUS_LABEL = {
    released: "Now Showing",
    upcoming: "Coming Soon",
};


//  component

const TheatresMovieShow = () => {

    const { movieId } = useParams();

    const navigate = useNavigate();

    const [movie, setMovie] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    const fetchMovie = async () => {

        try {

            setLoading(true);
            setError("");

            const response =
                await movieApi.getMovieById(movieId);

            setMovie(response.data);

        } catch (error) {

            console.error(
                "Failed to fetch movie:",
                error
            );

            setError(
                error.response?.data?.error?.message ||
                "Failed to load movie"
            );

        } finally {

            setLoading(false);

        }
    };


    useEffect(() => {

        fetchMovie();

    }, [movieId]);


    if (loading) {

        return (
            <div className="movie-details-state">
                <p>Loading movie...</p>
            </div>
        );
    }


    // missing, failed to load, or stopped / archived by the super admin
    if (error || !movie || movie.status === "inactive") {

        return (
            <div className="movie-details-state">

                <h2>
                    {movie?.status === "inactive"
                        ? "Movie not available"
                        : "Movie not found"}
                </h2>

                <p>
                    {error ||
                        (movie?.status === "inactive"
                            ? "This movie is not available right now."
                            : "The movie does not exist.")}
                </p>

                <button
                    onClick={() => navigate("/movies")}
                >
                    Back to Movies
                </button>

            </div>
        );
    }


    const isUpcoming = movie.status === "upcoming";

    // The Book Tickets button depends on OPEN SHOWS, not on the movie status.
    // open_show_count = shows with booking open (counted by the backend).
    const canBook = Number(movie.open_show_count) > 0;

    const languages = splitList(movie.language);
    const genres = splitList(movie.genre);

    const duration = formatDuration(
        movie.duration ?? movie.duration_minutes
    );

    const releaseDate = formatDate(movie.release_date);
    const runEnd = !isUpcoming ? getRunEnd(movie) : "";

    const daysLeft = isUpcoming
        ? daysUntil(movie.release_date)
        : null;

    const youTubeId = getYouTubeId(movie.trailer_url);

    const showTrailerLink = Boolean(movie.trailer_url) && !youTubeId;


    return (
        <div className="movie-details-page">

            <Link
                to="/movies"
                className="movie-details-back"
            >
                ← Back to Movies
            </Link>


            <section className="movie-details-card">

                {movie.banner_url && (
                    <div className="movie-details-banner">
                        <img
                            src={movie.banner_url}
                            alt=""
                        />
                    </div>
                )}


                <div className="movie-details">

                    {/* Poster */}

                    <div className="movie-details-poster">

                        {movie.poster_url ? (
                            <img
                                src={movie.poster_url}
                                alt={movie.title}
                            />
                        ) : (
                            <div className="movie-details-placeholder">
                                <MdOutlineDateRange />
                            </div>
                        )}

                    </div>


                    {/* Content */}

                    <div className="movie-details-content">

                        <span
                            className={`movie-details-status movie-details-status--${movie.status}`}
                        >
                            {STATUS_LABEL[movie.status] || movie.status}
                        </span>


                        <h1>{movie.title}</h1>


                        <div className="movie-details-meta">

                            {movie.certificate && (
                                <span className="movie-details-certificate">
                                    {movie.certificate}
                                </span>
                            )}

                            {duration && (
                                <span>⏱ {duration}</span>
                            )}

                            {releaseDate && (
                                <span>
                                     {isUpcoming ? "Releases " : ""}
                                    {releaseDate}
                                </span>
                            )}

                        </div>


                        {/* upcoming movie, booking not open yet */}
                        {isUpcoming && !canBook && daysLeft !== null && (
                            <p className="movie-details-notice">
                             <MdOutlineDateRange />   {daysLeft <= 0
                                    ? "Releasing today. Shows will open soon."
                                    : daysLeft === 1
                                    ? "Releasing tomorrow. Shows open on the release date."
                                    : `Releasing in ${daysLeft} days. Shows open on the release date.`}
                            </p>
                        )}

                        {/* upcoming movie, admin already opened booking */}
                        {isUpcoming && canBook && (
                            <p className="movie-details-notice">
                                Advance booking is open.
                            </p>
                        )}


                        {/* {runEnd && (
                            <p className="movie-details-notice movie-details-notice--run">
                                In theatres until {runEnd}
                            </p>
                        )} */}


                        {languages.length > 0 && (
                            <div className="movie-details-group">

                                <span className="movie-details-label">
                                    Languages
                                </span>

                                <div className="movie-details-chips">
                                    {languages.map((item) => (
                                        <span
                                            className="movie-details-chip"
                                            key={item}
                                        >
                                            {item}
                                        </span>
                                    ))}
                                </div>

                            </div>
                        )}


                        {genres.length > 0 && (
                            <div className="movie-details-group">

                                <span className="movie-details-label">
                                    Genres
                                </span>

                                <div className="movie-details-chips">
                                    {genres.map((item) => (
                                        <span
                                            className="movie-details-chip movie-details-chip--genre"
                                            key={item}
                                        >
                                            {item}
                                        </span>
                                    ))}
                                </div>

                            </div>
                        )}


                        <div className="movie-details-description">

                            <h2>About the Movie</h2>

                            {movie.description?.trim() ? (
                                <p>
                                    {movie.description}
                                </p>
                            ) : (
                                <p className="movie-details-description--empty">
                                    No description available for this movie yet.
                                </p>
                            )}

                        </div>


                        {(canBook || showTrailerLink) && (
                            <div className="movie-details-actions">

                                {canBook && (
                                    <Link
                                        to={`/movies/${movieId}/theatres`}
                                        className="movie-details-button"
                                    >
                                        Book Tickets
                                    </Link>
                                )}

                                {showTrailerLink && (
                                    <a
                                        href={movie.trailer_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="movie-details-trailer"
                                    >
                                        Watch Trailer
                                    </a>
                                )}

                            </div>
                        )}

                    </div>

                </div>

            </section>


            {/* Quick facts */}

            <section className="movie-facts">

                <h2>Movie Details</h2>

                <dl className="movie-facts-grid">

                    {releaseDate && (
                        <div>
                            <dt>Release date</dt>
                            <dd>{releaseDate}</dd>
                        </div>
                    )}

                    {duration && (
                        <div>
                            <dt>Duration</dt>
                            <dd>{duration}</dd>
                        </div>
                    )}

                    {languages.length > 0 && (
                        <div>
                            <dt>
                                {languages.length > 1
                                    ? "Languages"
                                    : "Language"}
                            </dt>
                            <dd>{languages.join(", ")}</dd>
                        </div>
                    )}

                    {genres.length > 0 && (
                        <div>
                            <dt>
                                {genres.length > 1
                                    ? "Genres"
                                    : "Genre"}
                            </dt>
                            <dd>{genres.join(", ")}</dd>
                        </div>
                    )}

                    {movie.certificate && (
                        <div>
                            <dt>Certificate</dt>
                            <dd>{movie.certificate}</dd>
                        </div>
                    )}

                    <div>
                        <dt>Status</dt>
                        <dd>
                            {STATUS_LABEL[movie.status] || movie.status}
                        </dd>
                    </div>

                    {runEnd && (
                        <div>
                            <dt>In theatres until</dt>
                            <dd>{runEnd}</dd>
                        </div>
                    )}

                </dl>

            </section>


            {/* Sticky booking bar */}

            {canBook && (
                <div className="movie-book-bar">

                    <div className="movie-book-bar-info">
                        <strong>{movie.title}</strong>
                        <span>
                            {[languages[0], duration]
                                .filter(Boolean)
                                .join(" ·  ")}
                        </span>
                    </div>

                    <Link
                        to={`/movies/${movieId}/theatres`}
                        className="movie-details-button"
                    >
                        🎟 Book Tickets
                    </Link>

                </div>
            )}


            {/* Trailer */}

            {youTubeId && (
                <section className="movie-trailer">

                    <h2>Trailer</h2>

                    <div className="movie-trailer-frame">
                        <iframe
                            src={`https://www.youtube.com/embed/${youTubeId}`}
                            title={`${movie.title} trailer`}
                            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            loading="lazy"
                        />
                    </div>

                </section>
            )}

        </div>
    );
};

export default TheatresMovieShow;