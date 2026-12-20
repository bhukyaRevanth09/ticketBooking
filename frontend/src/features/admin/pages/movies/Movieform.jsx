import { useState } from "react";
import { Link } from "react-router-dom";

import { MovieImage, isValidUrl } from "./MovieShared";
import './MoviePages.css';

export const EMPTY_MOVIE_FORM = {
    title: "",
    description: "",
    duration: "",
    language: "",
    genre: "",
    releaseDate: "",
    certificate: "",
    posterUrl: "",
    bannerUrl: "",
};

const MovieForm = ({
    initialValues = EMPTY_MOVIE_FORM,
    submitting,
    error,
    submitLabel,
    submittingLabel,
    cancelTo,
    onSubmit,
}) => {
    const [form, setForm] = useState({ ...EMPTY_MOVIE_FORM, ...initialValues });
    const [localError, setLocalError] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const title = form.title.trim();
        const posterUrl = form.posterUrl.trim();
        const bannerUrl = form.bannerUrl.trim();

        if (!title) {
            setLocalError("Enter the movie title.");
            return;
        }

        if (!form.duration || Number(form.duration) < 1) {
            setLocalError("Enter the duration in minutes, for example 150.");
            return;
        }

        if (posterUrl && !isValidUrl(posterUrl)) {
            setLocalError("The poster URL must start with http:// or https://.");
            return;
        }

        if (bannerUrl && !isValidUrl(bannerUrl)) {
            setLocalError("The banner URL must start with http:// or https://.");
            return;
        }

        setLocalError("");

        onSubmit({
            title,
            description: form.description.trim(),
            duration: Number(form.duration),
            language: form.language.trim(),
            genre: form.genre.trim(),
            releaseDate: form.releaseDate || null,
            certificate: form.certificate.trim(),
            posterUrl,
            bannerUrl,
        });
    };

    const shownError = localError || error;
    const initial = form.title.trim().charAt(0).toUpperCase() || "M";

    return (
        <form onSubmit={handleSubmit} noValidate>
            {shownError && (
                <div className="mv-alert" role="alert">
                    {shownError}
                </div>
            )}

            <div className="mv-form-layout">

                <div>
                    <section className="mv-card mv-section">
                        <div className="mv-section-head">
                            <h2>Basic information</h2>
                            <p>The title and story shown to customers.</p>
                        </div>

                        <div className="mv-form-grid">
                            <div className="mv-field mv-field-full">
                                <label htmlFor="title">
                                    Movie title <span className="mv-required">*</span>
                                </label>

                                <input
                                    id="title"
                                    name="title"
                                    placeholder="Enter movie title"
                                    value={form.title}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />
                            </div>

                            <div className="mv-field mv-field-full">
                                <label htmlFor="description">Description</label>

                                <textarea
                                    id="description"
                                    name="description"
                                    placeholder="A short synopsis of the movie"
                                    value={form.description}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />

                                <span className="mv-hint">
                                    {form.description.length} characters
                                </span>
                            </div>
                        </div>
                    </section>

                    <section className="mv-card mv-section">
                        <div className="mv-section-head">
                            <h2>Movie details</h2>
                            <p>Used for search, filters and showtime listings.</p>
                        </div>

                        <div className="mv-form-grid">
                            <div className="mv-field">
                                <label htmlFor="duration">
                                    Duration (minutes) <span className="mv-required">*</span>
                                </label>

                                <input
                                    id="duration"
                                    name="duration"
                                    type="number"
                                    min="1"
                                    placeholder="150"
                                    value={form.duration}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />
                            </div>

                            <div className="mv-field">
                                <label htmlFor="releaseDate">Release date</label>

                                <input
                                    id="releaseDate"
                                    name="releaseDate"
                                    type="date"
                                    value={form.releaseDate}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />
                            </div>

                            <div className="mv-field">
                                <label htmlFor="language">Language</label>

                                <input
                                    id="language"
                                    name="language"
                                    placeholder="Telugu"
                                    value={form.language}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />
                            </div>

                            <div className="mv-field">
                                <label htmlFor="certificate">Certificate</label>

                                <input
                                    id="certificate"
                                    name="certificate"
                                    list="mv-certificates"
                                    placeholder="U/A"
                                    value={form.certificate}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />

                                <datalist id="mv-certificates">
                                    <option value="U" />
                                    <option value="U/A" />
                                    <option value="A" />
                                    <option value="S" />
                                </datalist>
                            </div>

                            <div className="mv-field mv-field-full">
                                <label htmlFor="genre">Genre</label>

                                <input
                                    id="genre"
                                    name="genre"
                                    placeholder="Action, Drama"
                                    value={form.genre}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />

                                <span className="mv-hint">
                                    Separate multiple genres with commas.
                                </span>
                            </div>
                        </div>
                    </section>

                    <section className="mv-card mv-section">
                        <div className="mv-section-head">
                            <h2>Artwork</h2>
                            <p>
                                Paste image links. The previews on the right
                                update as you type.
                            </p>
                        </div>

                        <div className="mv-form-grid">
                            <div className="mv-field mv-field-full">
                                <label htmlFor="posterUrl">Poster URL</label>

                                <input
                                    id="posterUrl"
                                    name="posterUrl"
                                    type="url"
                                    placeholder="https://..."
                                    value={form.posterUrl}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />

                                <span className="mv-hint">
                                    Portrait image, 2:3 ratio (for example
                                    600 × 900). Shown on movie cards.
                                </span>
                            </div>

                            <div className="mv-field mv-field-full">
                                <label htmlFor="bannerUrl">Banner URL</label>

                                <input
                                    id="bannerUrl"
                                    name="bannerUrl"
                                    type="url"
                                    placeholder="https://..."
                                    value={form.bannerUrl}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />

                                <span className="mv-hint">
                                    Wide backdrop image, 16:9 ratio (for
                                    example 1920 × 1080). Shown behind the
                                    movie on its details page.
                                </span>
                            </div>
                        </div>
                    </section>

                    <div className="mv-form-actions">
                        <Link to={cancelTo} className="mv-btn mv-btn-secondary">
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="mv-btn mv-btn-primary"
                            disabled={submitting}
                        >
                            {submitting && <span className="mv-spinner" />}
                            {submitting ? submittingLabel : submitLabel}
                        </button>
                    </div>
                </div>

                <div className="mv-card mv-aside">
                    <h3>Live preview</h3>

                    <span className="mv-preview-label">Poster</span>

                    <div className="mv-preview-poster">
                        <MovieImage
                            src={form.posterUrl.trim()}
                            alt="Poster preview"
                            label={initial}
                        />
                    </div>

                    <span className="mv-preview-label">Banner</span>

                    <div className="mv-preview-banner">
                        <MovieImage
                            src={form.bannerUrl.trim()}
                            alt="Banner preview"
                            label={initial}
                        />
                    </div>
                </div>

            </div>
        </form>
    );
};

export default MovieForm;