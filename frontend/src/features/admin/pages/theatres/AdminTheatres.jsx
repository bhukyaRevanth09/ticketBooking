import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import adminApi from "../../api/adminApi";
import "../theatres/TheatrePages.css";

const AdminTheatres = () => {
    const [theatres, setTheatres] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");

    const loadTheatres = async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                await adminApi.getAllTheatres();

            setTheatres(
                Array.isArray(response?.data)
                    ? response.data
                    : []
            );
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to load theatres."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTheatres();
    }, []);

    const filteredTheatres = useMemo(() => {
        return theatres.filter((theatre) => {
            const searchText =
                search.toLowerCase().trim();

            const matchesSearch =
                !searchText ||
                theatre.name
                    ?.toLowerCase()
                    .includes(searchText) ||
                theatre.city
                    ?.toLowerCase()
                    .includes(searchText);

            const matchesStatus =
                status === "all" ||
                theatre.status === status;

            return matchesSearch && matchesStatus;
        });
    }, [theatres, search, status]);

    const handleStatusChange = async (theatre) => {
        const nextStatus =
            theatre.status === "active"
                ? "inactive"
                : "active";

        // if (
        //     !window.confirm(
        //         `Change theatre status to ${nextStatus}?`
        //     )
        // ) {
        //     return;
        // }

        try {
            await adminApi.updateTheatreStatus(
                theatre.id,
                nextStatus
            );

            await loadTheatres();
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to update theatre status."
            );
        }
    };

    return (
        <div className="admin-page">

            <div className="admin-page-header">
                <div>
                    <span className="admin-eyebrow">
                        THEATRE MANAGEMENT
                    </span>

                    <h1>Theatres</h1>

                    <p>
                        Manage your Bookora theatre network.
                    </p>
                </div>

                <Link
                    to="/admin/theatres/create"
                    className="admin-primary-button"
                >
                    + Create Theatre
                </Link>
            </div>

            <div className="admin-toolbar">

                <div className="admin-search">
                    <span>⌕</span>

                    <input
                        placeholder="Search theatre or city..."
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                    />
                </div>

                <select
                    className="admin-select"
                    value={status}
                    onChange={(e) =>
                        setStatus(e.target.value)
                    }
                >
                    <option value="all">
                        All Status
                    </option>

                    <option value="active">
                        Active
                    </option>

                    <option value="inactive">
                        Inactive
                    </option>
                </select>

                <button
                    className="admin-secondary-button"
                    onClick={loadTheatres}
                >
                    ↻ Refresh
                </button>
            </div>

            {error && (
                <div className="admin-alert admin-alert-error">
                    {error}
                </div>
            )}

            <div className="admin-card admin-table-card">

                {loading ? (
                    <div className="admin-loading-list">
                        {[1, 2, 3, 4, 5].map((item) => (
                            <div
                                className="admin-skeleton-row"
                                key={item}
                            />
                        ))}
                    </div>
                ) : filteredTheatres.length === 0 ? (
                    <div className="admin-empty">
                        <div className="admin-empty-icon">
                            ◫
                        </div>

                        <h3>No theatres found</h3>

                        <p>
                            Create your first theatre to get
                            started.
                        </p>
                    </div>
                ) : (
                    <div className="admin-table-wrapper">
                        <table className="admin-table">

                            <thead>
                                <tr>
                                    <th>Theatre</th>
                                    <th>Location</th>
                                    <th>Manager</th>
                                    <th>Status</th>
                                    <th />
                                </tr>
                            </thead>

                            <tbody>
                                {filteredTheatres.map(
                                    (theatre) => (
                                        <tr key={theatre.id}>

                                            <td>
                                                <div className="admin-person">
                                                    <div className="admin-avatar admin-avatar-theatre">
                                                        T
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {
                                                                theatre.name
                                                            }
                                                        </strong>

                                                        <span>
                                                            ID #
                                                            {
                                                                theatre.id
                                                            }
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <div>
                                                    {
                                                        theatre.city  ||
                                                        "—"
                                                    }

                                                    , {theatre.state && (
                                                        <span className="admin-muted">
                                                            {
                                                                theatre.state
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            <td>
                                                {theatre.manager_name ||
                                                    theatre.managerName ||
                                                    "Unassigned"}
                                            </td>

                                            <td>
                                                <span
                                                    className={`admin-status ${
                                                        theatre.status ===
                                                        "active"
                                                            ? "active"
                                                            : "inactive"
                                                    }`}
                                                >
                                                    {
                                                        theatre.status
                                                    }
                                                </span>
                                            </td>

                                            <td>
                                                <div className="admin-table-actions">

                                                    <Link
                                                        to={`/admin/theatres/${theatre.id}`}
                                                        className="admin-link-button"
                                                    >
                                                        View
                                                    </Link>

                                                    <Link
                                                        to={`/admin/theatres/${theatre.id}/edit`}
                                                        className="admin-link-button"
                                                    >
                                                        Edit
                                                    </Link>

                                                    <button
                                                        className="admin-action-button"
                                                        onClick={() =>
                                                            handleStatusChange(
                                                                theatre
                                                            )
                                                        }
                                                    >
                                                        {theatre.status ===
                                                        "active"
                                                            ? "Deactivate"
                                                            : "Activate"}
                                                    </button>

                                                </div>
                                            </td>

                                        </tr>
                                    )
                                )}
                            </tbody>

                        </table>
                    </div>
                )}

            </div>
        </div>
    );
};

export default AdminTheatres;