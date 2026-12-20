import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import adminApi from "../../api/adminApi";
import "./UserPages.css";

const AdminUsers = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");

    const loadUsers = async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                await adminApi.getAllUsers();
        
            setUsers(
                Array.isArray(response?.data?.users)
                    ? response.data.users
                    : []
            );
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to load users."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const filteredUsers = useMemo(() => {
        return users.filter((user) => {
            const value =
                search.toLowerCase().trim();

            const matchesSearch =
                !value ||
                user.name
                    ?.toLowerCase()
                    .includes(value) ||
                user.email
                    ?.toLowerCase()
                    .includes(value);

            const matchesStatus =
                status === "all" ||
                user.status === status;

            return matchesSearch && matchesStatus;
        });
    }, [users, search, status]);

    const changeStatus = async (user) => {
        const active = user.status === "active";

        // if (
        //     !window.confirm(
        //         `Are you sure you want to ${
        //             active ? "suspend" : "activate"
        //         } this user?`
        //     )
        // ) {
        //     return;
        // }

        try {
            if (active) {
                await adminApi.suspendUser(user.id);
            } else {
                await adminApi.activateUser(user.id);
            }

            await loadUsers();
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to update user."
            );
        }
    };

    return (
        <div className="admin-page">

            <div className="admin-page-header">
                <div>
                    <span className="admin-eyebrow">
                        USER MANAGEMENT
                    </span>

                    <h1>Users</h1>

                    <p>
                        View and manage registered Bookora
                        users.
                    </p>
                </div>
            </div>

            <div className="admin-toolbar">

                <div className="admin-search">
                    <span>⌕</span>

                    <input
                        placeholder="Search users..."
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
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">
                        Inactive
                    </option>
                    <option value="suspended">
                        Suspended
                    </option>
                </select>

                <button
                    className="admin-secondary-button"
                    onClick={loadUsers}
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
                ) : filteredUsers.length === 0 ? (
                    <div className="admin-empty">
                        <div className="admin-empty-icon">
                            ◉
                        </div>

                        <h3>No users found</h3>

                        <p>
                            No users match the current filters.
                        </p>
                    </div>
                ) : (
                    <div className="admin-table-wrapper">
                        <table className="admin-table">

                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th />
                                </tr>
                            </thead>

                            <tbody>
                                {filteredUsers.map(
                                    (user) => (
                                        <tr key={user.id}>

                                            <td>
                                                <div className="admin-person">

                                                    <div className="admin-avatar">
                                                        {user.name
                                                            ?.charAt(0)
                                                            ?.toUpperCase() ||
                                                            "U"}
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {user.name ||
                                                                "Unnamed User"}
                                                        </strong>

                                                        <span>
                                                            ID #
                                                            {
                                                                user.id
                                                            }
                                                        </span>
                                                    </div>

                                                </div>
                                            </td>

                                            <td>
                                                {user.email}
                                            </td>

                                            <td>
                                                {user.role_name ||
                                                    user.role ||
                                                    "USER"}
                                            </td>

                                            <td>
                                                <span
                                                    className={`admin-status ${
                                                        user.status ===
                                                        "active"
                                                            ? "active"
                                                            : "inactive"
                                                    }`}
                                                >
                                                    {
                                                        user.status
                                                    }
                                                </span>
                                            </td>

                                            <td>
                                                <div className="admin-table-actions">

                                                    <Link
                                                        to={`/admin/users/${user.id}`}
                                                        className="admin-link-button"
                                                    >
                                                        View
                                                    </Link>

                                                    <button
                                                        className={`admin-action-button ${
                                                            user.status ===
                                                            "active"
                                                                ? "danger"
                                                                : "success"
                                                        }`}
                                                        onClick={() =>
                                                            changeStatus(
                                                                user
                                                            )
                                                        }
                                                    >
                                                        {user.status ===
                                                        "active"
                                                            ? "Suspend"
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

export default AdminUsers;