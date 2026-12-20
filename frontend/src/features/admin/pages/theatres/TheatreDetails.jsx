import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import adminApi from "../../api/adminApi";
import "../theatres/TheatrePages.css";

const TheatreDetails = () => {
    const { theatreId } = useParams();

    const [theatre, setTheatre] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadTheatre = async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                await adminApi.getTheatreById(theatreId);

            setTheatre(response?.data || null);

        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to load theatre."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTheatre();
    }, [theatreId]);

    const handleStatus = async () => {
        if (!theatre) return;

        const nextStatus =
            theatre.status === "active"
                ? "inactive"
                : "active";

        if (
            !window.confirm(
                `Change theatre status to ${nextStatus}?`
            )
        ) {
            return;
        }

        try {
            setError("");

            await adminApi.updateTheatreStatus(
                theatre.id,
                nextStatus
            );

            await loadTheatre();

        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to update theatre."
            );
        }
    };

    if (loading) {
        return (
            <div className="admin-page">
                <div className="admin-loading-page">
                    Loading theatre...
                </div>
            </div>
        );
    }

    if (!theatre) {
        return (
            <div className="admin-page">
                <div className="admin-empty">
                    <h3>Theatre not found</h3>

                    <Link
                        to="/admin/theatres"
                        className="admin-primary-button"
                    >
                        Back to Theatres
                    </Link>
                </div>
            </div>
        );
    }

    const mapUrl =
        theatre.latitude &&
        theatre.longitude
            ? `https://www.google.com/maps?q=${theatre.latitude},${theatre.longitude}`
            : null;

    return (
        <div className="admin-page">

            {/* Header */}

            <div className="admin-page-header">

                <div>

                    <span className="admin-eyebrow">
                        THEATRE PROFILE
                    </span>

                    <h1>{theatre.name}</h1>

                    <p>
                        Theatre ID #{theatre.id}
                    </p>

                </div>

                <div className="admin-header-actions">

                    <Link
                        to="/admin/theatres"
                        className="admin-secondary-button"
                    >
                        ← Back
                    </Link>

                    <Link
                        to={`/admin/theatres/${theatre.id}/edit`}
                        className="admin-primary-button"
                    >
                        Edit Theatre
                    </Link>

                </div>

            </div>

            {/* Error */}

            {error && (
                <div className="admin-alert admin-alert-error">
                    {error}
                </div>
            )}

            <div className="admin-detail-grid">

                {/* Profile Card */}

                <section className="admin-card admin-profile-card">

                    <div className="admin-large-avatar">
                        {theatre.name?.charAt(0)?.toUpperCase() || "T"}
                    </div>

                    <h2>{theatre.name}</h2>

                    <p>
                        {theatre.city || "Location unavailable"}
                    </p>

                    <span
                        className={`admin-status ${
                            theatre.status === "active"
                                ? "active"
                                : "inactive"
                        }`}
                    >
                        {theatre.status}
                    </span>

                </section>


                {/* Theatre Information */}

                <section className="admin-card">

                    <div className="admin-detail-header">
                        <h2>Theatre Information</h2>
                    </div>

                    <div className="admin-detail-list">

                        <div>
                            <span>Name</span>
                            <strong>
                                {theatre.name || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Phone</span>
                            <strong>
                                {theatre.phone || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Address</span>
                            <strong>
                                {theatre.address || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>City</span>
                            <strong>
                                {theatre.city || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>State</span>
                            <strong>
                                {theatre.state || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Pincode</span>
                            <strong>
                                {theatre.pincode || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Latitude</span>
                            <strong>
                                {theatre.latitude ?? "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Longitude</span>
                            <strong>
                                {theatre.longitude ?? "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Manager</span>
                            <strong>
                                {theatre.manager_name ||
                                    theatre.managerName ||
                                    "Unassigned"}
                            </strong>
                        </div>

                    </div>


                    {/* Map */}

                    {mapUrl && (
                        <a
                            href={mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-secondary-button"
                        >
                            View Location on Map
                        </a>
                    )}


                    {/* Status */}

                    <button
                        className="admin-secondary-button detail-status-button"
                        onClick={handleStatus}
                    >
                        {theatre.status === "active"
                            ? "Deactivate Theatre"
                            : "Activate Theatre"}
                    </button>

                </section>


                {/* Audit Information */}

                <section className="admin-card">

                    <div className="admin-detail-header">
                        <h2>Audit Information</h2>
                    </div>

                    <div className="admin-detail-list">

                        <div>
                            <span>Created By</span>
                            <strong>
                                {theatre.created_by || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Updated By</span>
                            <strong>
                                {theatre.updated_by || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Created At</span>
                            <strong>
                                {theatre.created_at
                                    ? new Date(
                                          theatre.created_at
                                      ).toLocaleString()
                                    : "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Updated At</span>
                            <strong>
                                {theatre.updated_at
                                    ? new Date(
                                          theatre.updated_at
                                      ).toLocaleString()
                                    : "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Deleted At</span>
                            <strong>
                                {theatre.deleted_at
                                    ? new Date(
                                          theatre.deleted_at
                                      ).toLocaleString()
                                    : "Not deleted"}
                            </strong>
                        </div>

                    </div>

                </section>

            </div>

        </div>
    );
};

export default TheatreDetails;