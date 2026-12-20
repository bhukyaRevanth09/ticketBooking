import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import adminApi from "../../api/adminApi";
import "./ManagerPages.css";

const ManagerDetails = () => {
    const { managerId } = useParams();

    const [manager, setManager] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState("");

    const loadManager = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await adminApi.getManagerById(managerId);

            setManager(response?.data || null);
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to load manager."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadManager();
    }, [managerId]);

    const handleStatusChange = async () => {
        if (!manager) return;

        const active = manager.status === "active";

        if (
            !window.confirm(
                `Are you sure you want to ${
                    active ? "deactivate" : "activate"
                } this manager?`
            )
        ) {
            return;
        }

        try {
            setActionLoading(true);
            setError("");

            if (active) {
                await adminApi.deactivateManager(manager.id);
            } else {
                await adminApi.activateManager(manager.id);
            }

            await loadManager();
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to update manager."
            );
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="mgr-page mgr-narrow">
                <div className="mgr-card">
                    <div className="mgr-skeleton-list">
                        {[1, 2, 3].map((item) => (
                            <div className="mgr-skeleton" key={item} />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (!manager) {
        return (
            <div className="mgr-page mgr-narrow">
                {error && (
                    <div className="mgr-alert mgr-alert-error" role="alert">
                        {error}
                    </div>
                )}

                <div className="mgr-card">
                    <div className="mgr-empty">
                        <div className="mgr-empty-icon">♙</div>

                        <h3>Manager not found</h3>

                        <p>
                            This manager may have been removed, or the
                            link is incorrect.
                        </p>

                        <Link
                            to="/admin/managers"
                            className="mgr-btn mgr-btn-primary"
                        >
                            Back to managers
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const isActive = manager.status === "active";
    const statusClass =
        manager.status === "pending"
            ? "pending"
            : isActive
            ? "active"
            : "inactive";

    const theatreName = manager.theatre_name || manager.theatreName;

    return (
        <div className="mgr-page mgr-narrow">

            <div className="mgr-header">
                <div>
                    <Link to="/admin/managers" className="mgr-crumb">
                        ← Managers
                    </Link>

                    <h1 className="mgr-title">{manager.name}</h1>

                    <p className="mgr-subtitle">
                        Manager ID #{manager.id}
                    </p>
                </div>

                <div className="mgr-header-actions">
                    <button
                        className={`mgr-btn ${
                            isActive ? "mgr-btn-danger" : "mgr-btn-primary"
                        }`}
                        onClick={handleStatusChange}
                        disabled={actionLoading}
                    >
                        {actionLoading
                            ? "Updating..."
                            : isActive
                            ? "Deactivate manager"
                            : "Activate manager"}
                    </button>
                </div>
            </div>

            {error && (
                <div className="mgr-alert mgr-alert-error" role="alert">
                    {error}
                </div>
            )}

            <div className="mgr-hero">
                <div className="mgr-hero-avatar">
                    {manager.name?.charAt(0)?.toUpperCase() || "M"}
                </div>

                <div className="mgr-hero-body">
                    <h2>{manager.name}</h2>

                    <p>{manager.email}</p>

                    <span className={`mgr-status ${statusClass}`}>
                        {manager.status}
                    </span>
                </div>
            </div>

            <div className="mgr-card">
                <div className="mgr-section-head">
                    <h3>Manager details</h3>
                    <p>Account and theatre assignment information.</p>
                </div>

                <div className="mgr-detail-grid">

                    <div className="mgr-detail-item">
                        <span>Full name</span>
                        <strong>{manager.name || "—"}</strong>
                    </div>

                    <div className="mgr-detail-item">
                        <span>Email</span>
                        <strong>{manager.email || "—"}</strong>
                    </div>

                    <div className="mgr-detail-item">
                        <span>Theatre</span>
                        <strong>{theatreName || "Not assigned"}</strong>
                    </div>

                    <div className="mgr-detail-item">
                        <span>Status</span>
                        <strong style={{ textTransform: "capitalize" }}>
                            {manager.status || "—"}
                        </strong>
                    </div>

                    <div className="mgr-detail-item">
                        <span>Created</span>
                        <strong>
                            {manager.created_at
                                ? new Date(manager.created_at).toLocaleString()
                                : "—"}
                        </strong>
                    </div>

                    <div className="mgr-detail-item">
                        <span>Manager ID</span>
                        <strong>#{manager.id}</strong>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default ManagerDetails;