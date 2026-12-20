import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import adminApi from "../../api/adminApi";
import "./UserPages.css";

const UserDetails = () => {
    const { userId } = useParams();

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadUser = async () => {
        try {
            setLoading(true);

            const response =
                await adminApi.getUserById(userId);

            setUser(response?.data || null);
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to load user."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUser();
    }, [userId]);

    const changeStatus = async () => {
        const active = user.status === "active";

        if (
            !window.confirm(
                `Are you sure you want to ${
                    active ? "suspend" : "activate"
                } this user?`
            )
        ) {
            return;
        }

        try {
            if (active) {
                await adminApi.suspendUser(user.id);
            } else {
                await adminApi.activateUser(user.id);
            }

            await loadUser();
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to update user."
            );
        }
    };

    if (loading) {
        return (
            <div className="admin-page">
                <div className="admin-loading-page">
                    Loading user...
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="admin-page">
                <div className="admin-empty">
                    <h3>User not found</h3>

                    <Link
                        to="/admin/users"
                        className="admin-primary-button"
                    >
                        Back to Users
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-page">

            <div className="admin-page-header">

                <div>
                    <span className="admin-eyebrow">
                        USER PROFILE
                    </span>

                    <h1>
                        {user.name || "User Profile"}
                    </h1>

                    <p>
                        User ID #{user.id}
                    </p>
                </div>

                <div className="admin-header-actions">

                    <Link
                        to="/admin/users"
                        className="admin-secondary-button"
                    >
                        ← Back
                    </Link>

                    <button
                        className="admin-primary-button"
                        onClick={changeStatus}
                    >
                        {user.status === "active"
                            ? "Suspend User"
                            : "Activate User"}
                    </button>

                </div>
            </div>

            {error && (
                <div className="admin-alert admin-alert-error">
                    {error}
                </div>
            )}

            <div className="admin-detail-grid">

                <section className="admin-card admin-profile-card">

                    <div className="admin-large-avatar">
                        {user.name
                            ?.charAt(0)
                            ?.toUpperCase() || "U"}
                    </div>

                    <h2>
                        {user.name || "Unnamed User"}
                    </h2>

                    <p>{user.email}</p>

                    <span
                        className={`admin-status ${
                            user.status === "active"
                                ? "active"
                                : "inactive"
                        }`}
                    >
                        {user.status}
                    </span>

                </section>

                <section className="admin-card">

                    <div className="admin-detail-header">
                        <h2>User Information</h2>
                    </div>

                    <div className="admin-detail-list">

                        <div>
                            <span>Name</span>
                            <strong>
                                {user.name || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Email</span>
                            <strong>
                                {user.email || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Role</span>
                            <strong>
                                {user.role_name ||
                                    user.role ||
                                    "USER"}
                            </strong>
                        </div>

                        <div>
                            <span>Status</span>
                            <strong>
                                {user.status || "—"}
                            </strong>
                        </div>

                        <div>
                            <span>Created</span>
                            <strong>
                                {user.created_at
                                    ? new Date(
                                          user.created_at
                                      ).toLocaleString()
                                    : "—"}
                            </strong>
                        </div>

                    </div>

                </section>

            </div>
        </div>
    );
};

export default UserDetails;