import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import adminApi from "../../api/adminApi";
import MovieForm from "./MovieForm";
import "./MoviePages.css";

const CreateMovie = () => {
    const navigate = useNavigate();

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleCreate = async (payload) => {
        try {
            setSubmitting(true);
            setError("");

            await adminApi.createMovie(payload);

            navigate("/admin/movies");
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to create the movie. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mv-page mv-narrow">

            <div className="mv-header">
                <div>
                    <Link to="/admin/movies" className="mv-crumb">
                        ← Movies
                    </Link>

                    <h1 className="mv-title">Add movie</h1>

                    <p className="mv-subtitle">
                        Add a new movie to the Bookora catalogue.
                    </p>
                </div>
            </div>

            <MovieForm
                submitting={submitting}
                error={error}
                submitLabel="Create movie"
                submittingLabel="Creating..."
                cancelTo="/admin/movies"
                onSubmit={handleCreate}
            />
        </div>
    );
};

export default CreateMovie;