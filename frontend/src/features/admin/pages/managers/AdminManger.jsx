import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import adminApi from "../../api/adminApi";
import "./ManagerPages.css";
import "./AssigModelAppend.css"

const getManagerTheatreId = (manager) =>
    manager?.theatre_id ?? manager?.theatreId ?? "";

const getTheatreLabel = (theatre) => {
    const place = theatre.city || theatre.location || theatre.address;

    return place ? `${theatre.name} — ${place}` : theatre.name;
};

const AdminManagers = () => {
    const [managers, setManagers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    // ---- Assign theatre modal ----
    const [assignManager, setAssignManager] = useState(null);
    const [theatres, setTheatres] = useState([]);
    const [theatresLoading, setTheatresLoading] = useState(false);
    const [selectedTheatre, setSelectedTheatre] = useState("");
    const [assigning, setAssigning] = useState(false);
    const [modalError, setModalError] = useState("");

    const loadManagers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await adminApi.getAllManagers();

            setManagers(
                Array.isArray(response?.data) ? response.data : []
            );
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                err?.message ||
                "Unable to load managers."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadManagers();
    }, []);

    const stats = useMemo(() => {
        const active = managers.filter((m) => m.status === "active").length;

        return {
            total: managers.length,
            active,
            inactive: managers.length - active,
        };
    }, [managers]);

    const filteredManagers = useMemo(() => {
        const searchValue = search.toLowerCase().trim();

        return managers.filter((manager) => {
            const name = manager.name?.toLowerCase() || "";
            const email = manager.email?.toLowerCase() || "";

            const matchesSearch =
                !searchValue ||
                name.includes(searchValue) ||
                email.includes(searchValue);

            const matchesStatus =
                statusFilter === "all" ||
                manager.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [managers, search, statusFilter]);

    const handleStatusChange = async (manager) => {
        const isActive = manager.status === "active";

        try {
            setActionLoading(manager.id);
            setError("");

            if (isActive) {
                await adminApi.deactivateManager(manager.id);
            } else {
                await adminApi.activateManager(manager.id);
            }

            await loadManagers();
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to update manager status."
            );
        } finally {
            setActionLoading(null);
        }
    };

    /* 
       Assign theatre
        */

    const openAssign = async (manager) => {
        setAssignManager(manager);
        setSelectedTheatre(String(getManagerTheatreId(manager) || ""));
        setModalError("");

        // Load the theatre list once, then reuse it
        if (theatres.length > 0) return;

        try {
            setTheatresLoading(true);

            const response = await adminApi.getAllTheatres();

            setTheatres(
                Array.isArray(response?.data) ? response.data : []
            );
        } catch (err) {
            setModalError(
                err?.response?.data?.error?.message ||
                "Unable to load theatres."
            );
        } finally {
            setTheatresLoading(false);
        }
    };

    const closeAssign = () => {
        if (assigning) return;

        setAssignManager(null);
        setSelectedTheatre("");
        setModalError("");
    };

    const handleAssign = async () => {
        if (!selectedTheatre) {
            setModalError("Select a theatre to assign.");
            return;
        }

        try {
            setAssigning(true);
            setModalError("");

            await adminApi.assignTheatreToManager(
                assignManager.id,
                Number(selectedTheatre)
            );

            setAssigning(false);
            setAssignManager(null);
            setSelectedTheatre("");

            await loadManagers();
        } catch (err) {
            setModalError(
                err?.response?.data?.error?.message ||
                "Unable to assign the theatre. Please try again."
            );
            setAssigning(false);
        }
    };

    // Close the modal with the Escape key
    useEffect(() => {
        if (!assignManager) return undefined;

        const onKey = (e) => {
            if (e.key === "Escape") closeAssign();
        };

        window.addEventListener("keydown", onKey);

        return () => window.removeEventListener("keydown", onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [assignManager, assigning]);

    const currentTheatreId = assignManager
        ? String(getManagerTheatreId(assignManager) || "")
        : "";

    return (
        <div className="mgr-page">

            <div className="mgr-header">
                <div>
                    <h1 className="mgr-title">Managers</h1>

                    <p className="mgr-subtitle">
                        Manage theatre managers, assign their theatre and
                        control their account access.
                    </p>
                </div>

                <div className="mgr-header-actions">
                    <Link
                        to="/admin/managers/create"
                        className="mgr-btn mgr-btn-primary"
                    >
                        + Invite manager
                    </Link>
                </div>
            </div>

            <div className="mgr-stats">
                <div className="mgr-stat">
                    <span className="mgr-stat-value">{stats.total}</span>
                    <span className="mgr-stat-label">Total managers</span>
                </div>

                <div className="mgr-stat">
                    <span className="mgr-stat-value">{stats.active}</span>
                    <span className="mgr-stat-label">Active</span>
                </div>

                <div className="mgr-stat">
                    <span className="mgr-stat-value">{stats.inactive}</span>
                    <span className="mgr-stat-label">Inactive</span>
                </div>
            </div>

            <div className="mgr-toolbar">
                <div className="mgr-search">
                    <span>⌕</span>

                    <input
                        type="text"
                        placeholder="Search by name or email"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    className="mgr-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>

                <button
                    className="mgr-btn mgr-btn-secondary"
                    onClick={loadManagers}
                    disabled={loading}
                >
                    ↻ Refresh
                </button>
            </div>

            {error && (
                <div className="mgr-alert mgr-alert-error" role="alert">
                    {error}
                </div>
            )}

            <div className="mgr-card">

                {loading ? (
                    <div className="mgr-skeleton-list">
                        {[1, 2, 3, 4, 5].map((item) => (
                            <div className="mgr-skeleton" key={item} />
                        ))}
                    </div>
                ) : filteredManagers.length === 0 ? (
                    <div className="mgr-empty">
                        <div className="mgr-empty-icon">♙</div>

                        <h3>No managers found</h3>

                        <p>
                            {managers.length === 0
                                ? "You haven't invited any managers yet. Invite one to get started."
                                : "No managers match your search or filter. Try different keywords."}
                        </p>

                        {managers.length === 0 && (
                            <Link
                                to="/admin/managers/create"
                                className="mgr-btn mgr-btn-primary"
                            >
                                Invite manager
                            </Link>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="mgr-table-wrap">
                            <table className="mgr-table">
                                <thead>
                                    <tr>
                                        <th>Manager</th>
                                        <th>Email</th>
                                        <th>Theatre</th>
                                        <th>Status</th>
                                        <th>Created</th>
                                        <th />
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredManagers.map((manager) => {
                                        const isActive =
                                            manager.status === "active";

                                        const theatreName =
                                            manager.theatre_name ||
                                            manager.theatreName;

                                        return (
                                            <tr key={manager.id}>
                                                <td>
                                                    <div className="mgr-person">
                                                        <div className="mgr-avatar">
                                                            {manager.name
                                                                ?.charAt(0)
                                                                ?.toUpperCase() || "M"}
                                                        </div>

                                                        <div>
                                                            <strong>
                                                                {manager.name ||
                                                                    "Unnamed manager"}
                                                            </strong>
                                                            <small>
                                                                ID #{manager.id}
                                                            </small>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>{manager.email || "—"}</td>

                                                <td>
                                                    {theatreName ? (
                                                        <span className="mgr-theatre">
                                                            {theatreName}
                                                        </span>
                                                    ) : (
                                                        <span className="mgr-muted">
                                                            Not assigned
                                                        </span>
                                                    )}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`mgr-status ${
                                                            manager.status === "pending"
                                                                ? "pending"
                                                                : isActive
                                                                ? "active"
                                                                : "inactive"
                                                        }`}
                                                    >
                                                        {manager.status || "unknown"}
                                                    </span>
                                                </td>

                                                <td className="mgr-muted">
                                                    {manager.created_at
                                                        ? new Date(
                                                              manager.created_at
                                                          ).toLocaleDateString()
                                                        : "—"}
                                                </td>

                                                <td>
                                                    <div className="mgr-row-actions">
                                                        <Link
                                                            to={`/admin/managers/${manager.id}`}
                                                            className="mgr-btn mgr-btn-secondary mgr-btn-sm"
                                                        >
                                                            View
                                                        </Link>

                                                        <button
                                                            className="mgr-btn mgr-btn-secondary mgr-btn-sm"
                                                            onClick={() =>
                                                                openAssign(manager)
                                                            }
                                                        >
                                                            {theatreName
                                                                ? "Change theatre"
                                                                : "Assign theatre"}
                                                        </button>

                                                        <button
                                                            className={`mgr-btn mgr-btn-sm ${
                                                                isActive
                                                                    ? "mgr-btn-danger"
                                                                    : "mgr-btn-success"
                                                            }`}
                                                            disabled={
                                                                actionLoading === manager.id
                                                            }
                                                            onClick={() =>
                                                                handleStatusChange(manager)
                                                            }
                                                        >
                                                            {actionLoading === manager.id
                                                                ? "Updating..."
                                                                : isActive
                                                                ? "Deactivate"
                                                                : "Activate"}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="mgr-table-footer">
                            Showing {filteredManagers.length} of{" "}
                            {managers.length} managers
                        </div>
                    </>
                )}
            </div>

            {/* ---------- Assign theatre modal ---------- */}
            {assignManager && (
                <div className="mgr-modal-overlay" onClick={closeAssign}>
                    <div
                        className="mgr-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="assign-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mgr-modal-head">
                            <div>
                                <h2 id="assign-title">
                                    {currentTheatreId
                                        ? "Change theatre"
                                        : "Assign theatre"}
                                </h2>

                                <p>
                                    Choose the theatre{" "}
                                    <strong>
                                        {assignManager.name || assignManager.email}
                                    </strong>{" "}
                                    will manage.
                                </p>
                            </div>

                            <button
                                className="mgr-modal-close"
                                onClick={closeAssign}
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>

                        {modalError && (
                            <div className="mgr-alert mgr-alert-error" role="alert">
                                {modalError}
                            </div>
                        )}

                        <div className="mgr-modal-field">
                            <label htmlFor="assign-theatre">Theatre</label>

                            <select
                                id="assign-theatre"
                                className="mgr-select mgr-select-full"
                                value={selectedTheatre}
                                onChange={(e) => setSelectedTheatre(e.target.value)}
                                disabled={theatresLoading || assigning}
                            >
                                <option value="">
                                    {theatresLoading
                                        ? "Loading theatres..."
                                        : "Select a theatre"}
                                </option>

                                {theatres.map((theatre) => (
                                    <option key={theatre.id} value={theatre.id}>
                                        {getTheatreLabel(theatre)}
                                    </option>
                                ))}
                            </select>

                            {!theatresLoading && theatres.length === 0 && !modalError && (
                                <span className="mgr-modal-hint">
                                    No theatres found. Create a theatre first.
                                </span>
                            )}
                        </div>

                        <div className="mgr-modal-actions">
                            <button
                                className="mgr-btn mgr-btn-secondary"
                                onClick={closeAssign}
                                disabled={assigning}
                            >
                                Cancel
                            </button>

                            <button
                                className="mgr-btn mgr-btn-primary"
                                onClick={handleAssign}
                                disabled={
                                    assigning ||
                                    theatresLoading ||
                                    !selectedTheatre ||
                                    selectedTheatre === currentTheatreId
                                }
                            >
                                {assigning ? "Assigning..." : "Assign theatre"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminManagers;