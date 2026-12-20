import { Link } from "react-router-dom";

import "./MovieCard.css";

const MovieCard = ({ movie }) => {
    

    return (
        <article className="movie-card">

            <Link
                to={`/movies/${movie.id}`}
                className="movie-card-image-link"
            >
                {movie.poster_url ? (
                    <img
                        src={movie.poster_url}
                        alt={movie.title}
                        className="movie-card-image"
                    />
                ) : (
                    <div className="movie-card-placeholder">
                        🎬
                    </div>
                )}
            </Link>


            <div className="movie-card-content">

                <div className="movie-card-title-row">

                    <h2>
                        <Link
                            to={`/movies/${movie.id}`}
                        >
                            {movie.title}
                        </Link>
                    </h2>

                    {movie.certificate && (
                        <span className="movie-certificate">
                            {movie.certificate}
                        </span>
                    )}

                </div>


                <div className="movie-card-rating">
                    ⭐ {movie.rating || "N/A"}
                </div>


                <p className="movie-card-meta">
                    {movie.language}

                    {movie.duration_minutes && (
                        <>
                            {" • "}
                            {Math.floor(
                                movie.duration_minutes / 60
                            )}h{" "}
                            {movie.duration_minutes % 60}m
                        </>
                    )}
                </p>


                {movie.genre && (
                    <p className="movie-card-genre">
                        {movie.genre}
                    </p>
                )}


                <Link
                    to={`/movies/${movie.id}`}
                    className="movie-card-button"
                >
                    View Details
                </Link>

            </div>

        </article>
    );
};

export default MovieCard;