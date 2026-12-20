import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import adminApi from "../../api/adminApi";
import MovieForm from "./MovieForm";
import { getBanner, getPoster } from "./MovieShared";
import "./MoviePages.css";

const EditMovie = () => {
    const { movieId } = useParams();
    const navigate = useNavigate();

    const [initialValues, setInitialValues] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadMovie = async () => {
            try {
                const response = await adminApi.getMovieById(movieId);
                const movie = response?.data;

                if (movie) {
                    setInitialValues({
                        title: movie.title || "",
                        description: movie.description || "",
                        duration: movie.duration || "",
                        language: movie.language || "",
                        genre: movie.genre || "",
                        releaseDate: movie.release_date
                            ? String(movie.release_date).slice(0, 10)
                            : "",
                        certificate: movie.certificate || "",
                        posterUrl: getPoster(movie),
                        bannerUrl: getBanner(movie),
                    });
                }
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

    const handleUpdate = async (payload) => {
        try {
            setSubmitting(true);
            setError("");

            await adminApi.updateMovie(movieId, payload);

            navigate(`/admin/movies/${movieId}`);
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to save changes. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="mv-page mv-narrow">
                <div className="mv-skeleton-block" />
            </div>
        );
    }

    if (!initialValues) {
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
                        <p>This movie may have been removed.</p>

                        <Link to="/admin/movies" className="mv-btn mv-btn-primary">
                            Back to movies
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="mv-page mv-narrow">

            <div className="mv-header">
                <div>
                    <Link to={`/admin/movies/${movieId}`} className="mv-crumb">
                        ← Movie details
                    </Link>

                    <h1 className="mv-title">Edit movie</h1>

                    <p className="mv-subtitle">
                        Update the details, poster and banner for this movie.
                    </p>
                </div>
            </div>

            <MovieForm
                initialValues={initialValues}
                submitting={submitting}
                error={error}
                submitLabel="Save changes"
                submittingLabel="Saving..."
                cancelTo={`/admin/movies/${movieId}`}
                onSubmit={handleUpdate}
            />
        </div>
    );
};

export default EditMovie;