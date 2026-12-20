// src/features/admin/pages/AdminDashboard.jsx

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PERMISSIONS } from "../../../constrants/roles";
import adminApi from "../api/adminApi";
import "./AdminPages.css";

/* ---------------------------------- Icons -------------------------------- */

const UsersIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M4.5 19.5v-1.2a3.3 3.3 0 0 1 3.3-3.3h4.4a3.3 3.3 0 0 1 3.3 3.3v1.2" />
        <circle cx="9.5" cy="8.3" r="3.05" />
        <path d="M15.8 8.6a2.6 2.6 0 0 1 0 5" />
        <path d="M19.5 19.5v-1a3 3 0 0 0-2.1-2.85" />
    </svg>
);

const TheatreIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M4 10.2 12 4l8 6.2" />
        <path d="M5.3 9.6V20h13.4V9.6" />
        <path d="M9.8 20v-5.2h4.4V20" />
    </svg>
);

const FilmIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <rect x="3.5" y="4.7" width="17" height="14.6" rx="2" />
        <path d="M8.1 4.7v14.6M15.9 4.7v14.6M3.5 9.6h4.6M3.5 14.4h4.6M15.9 9.6h4.6M15.9 14.4h4.6" />
    </svg>
);

const TicketIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M4.2 9.4a2 2 0 0 1 2-2h11.6a2 2 0 0 1 2 2v1a1.7 1.7 0 0 0 0 3.2v1a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2v-1a1.7 1.7 0 0 0 0-3.2v-1Z" />
        <path d="M10.2 7.6v8.8" strokeDasharray="1.6 1.8" />
    </svg>
);

const ManagerIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <rect x="4" y="7.2" width="16" height="11.8" rx="2" />
        <path d="M9 7.2V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6v1.6" />
        <path d="M4 12.6h16" />
    </svg>
);

const RefreshIcon = ({ spinning }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={spinning ? "admin-spin" : ""}
    >
        <path d="M20 8a8 8 0 0 0-14-2.7" />
        <path d="M4 4v4h4" />
        <path d="M4 16a8 8 0 0 0 14 2.7" />
        <path d="M20 20v-4h-4" />
    </svg>
);

/* --------------------------------- Config -------------------------------- */

const STAT_CONFIG = [
    {
        key: "totalUsers",
        label: "Total Users",
        icon: UsersIcon,
        tone: "blue"
    },
    {
        key: "totalTheatres",
        label: "Theatres",
        icon: TheatreIcon,
        tone: "burgundy"
    },
    {
        key: "totalMovies",
        label: "Movies",
        icon: FilmIcon,
        tone: "gold"
    },
    {
        key: "totalBookings",
        label: "Bookings",
        icon: TicketIcon,
        tone: "green"
    }
];

const QUICK_ACTIONS = [
    {
        permission: PERMISSIONS.USER_READ,
        to: "/admin/users",
        icon: UsersIcon,
        tone: "blue",
        title: "Manage Users",
        description: "View and manage registered users."
    },
    {
        permission: PERMISSIONS.THEATRE_READ,
        to: "/admin/theatres",
        icon: TheatreIcon,
        tone: "burgundy",
        title: "Manage Theatres",
        description: "Manage theatres and their details."
    },
    {
        permission: PERMISSIONS.MANAGER_READ,
        to: "/admin/managers",
        icon: ManagerIcon,
        tone: "plum",
        title: "Manage Managers",
        description: "Manage theatre and event managers."
    },
    {
        permission: PERMISSIONS.MOVIE_READ,
        to: "/admin/movies",
        icon: FilmIcon,
        tone: "gold",
        title: "Manage Movies",
        description: "Add, edit, and remove movie listings."
    },
    {
        permission: PERMISSIONS.BOOKING_READ,
        to: "/admin/bookings",
        icon: TicketIcon,
        tone: "green",
        title: "Manage Bookings",
        description: "Review and manage ticket bookings."
    },
    {
    permission: PERMISSIONS.SHOW_READ,
    to: "/admin/shows",
    icon: TicketIcon,
    tone: "plum",
    title: "Manage Shows",
    description: "Control show booking and cancellations."
},
];

const numberFormatter = new Intl.NumberFormat("en-IN");

/* ------------------------------- Component -------------------------------- */

const AdminDashboard = () => {

    const user = JSON.parse(
        localStorage.getItem("user") || "null"
    );

    const firstName = user?.name?.split(" ")[0];

    const [stats, setStats] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);

    const hasPermission = (permission) => {
        return (
            Boolean(permission) &&
            user?.permissions?.includes(permission)
        );
    };

    const fetchStats = useCallback(async () => {

        setIsLoading(true);
        setError(null);

        try {

            const response =
                await adminApi.getDashboardStats();

            setStats(response.data);

            setLastUpdated(new Date());

        } catch (err) {

            setError(
                err?.response?.data?.error?.message ||
                err?.response?.data?.message ||
                "Couldn't load the latest numbers."
            );

        } finally {

            setIsLoading(false);

        }

    }, []);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    const visibleActions =
        QUICK_ACTIONS.filter(
            (action) => hasPermission(action.permission)
        );

    const today = new Date().toLocaleDateString(
        "en-IN",
        {
            weekday: "long",
            day: "numeric",
            month: "long"
        }
    );

    return (
        <div className="admin-page">

            {/* Page Header */}

            <div className="admin-page-header">

                <div>
                    <h1>
                        Welcome back
                        {firstName ? `, ${firstName}` : ""}
                    </h1>

                    <p>
                        {today} — here's a look at your
                        ticket booking platform.
                    </p>
                </div>

            </div>


            {/* Statistics */}

            <div className="admin-section">

                <div className="admin-section-header">

                    <div>
                        <h2>Overview</h2>

                        <p>
                            A snapshot of your platform right now.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="admin-refresh-button"
                        onClick={fetchStats}
                        disabled={isLoading}
                    >
                        <RefreshIcon
                            spinning={isLoading}
                        />

                        <span>
                            {isLoading
                                ? "Refreshing…"
                                : lastUpdated
                                ? `Updated ${lastUpdated.toLocaleTimeString(
                                      "en-IN",
                                      {
                                          hour: "2-digit",
                                          minute: "2-digit"
                                      }
                                  )}`
                                : "Refresh"}
                        </span>
                    </button>

                </div>


                {error ? (

                    <div className="admin-inline-error">

                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={fetchStats}
                        >
                            Try again
                        </button>

                    </div>

                ) : (

                    <div className="admin-stats-grid">

                        {STAT_CONFIG.map(
                            ({
                                key,
                                label,
                                icon: Icon,
                                tone
                            }) => (

                                <div
                                    className="admin-stat-card"
                                    key={key}
                                >

                                    <div
                                        className={`admin-icon-badge admin-tone-${tone}`}
                                    >
                                        <Icon />
                                    </div>

                                    <div>

                                        <span>{label}</span>

                                        {isLoading ? (

                                            <div
                                                className="admin-stat-skeleton"
                                                aria-hidden="true"
                                            />

                                        ) : (

                                            <p className="admin-stat-value">
                                                {numberFormatter.format(
                                                    stats?.[key] ?? 0
                                                )}
                                            </p>

                                        )}

                                    </div>

                                </div>

                            )
                        )}

                    </div>

                )}

            </div>


            {/* Quick Actions */}

            <div className="admin-section">

                <div className="admin-section-header">

                    <div>
                        <h2>Quick Actions</h2>

                        <p>
                            Frequently used administration options.
                        </p>
                    </div>

                </div>


                {visibleActions.length > 0 ? (

                    <div className="admin-action-grid">

                        {visibleActions.map(
                            ({
                                to,
                                icon: Icon,
                                tone,
                                title,
                                description
                            }) => (

                                <Link
                                    to={to}
                                    className="admin-action-card"
                                    key={to}
                                >

                                    <div
                                        className={`admin-icon-badge admin-tone-${tone}`}
                                    >
                                        <Icon />
                                    </div>

                                    <div>

                                        <h3>{title}</h3>

                                        <p>
                                            {description}
                                        </p>

                                    </div>

                                </Link>

                            )
                        )}

                    </div>

                ) : (

                    <div className="admin-empty-state">

                        <p>
                            No quick actions are available
                            for your role yet.
                        </p>

                    </div>

                )}

            </div>

        </div>
    );
};

export default AdminDashboard;