import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import adminApi from "../../api/adminApi";
import "./ManagerPages.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CreateManager = () => {
    const navigate = useNavigate();
    const redirectTimer = useRef(null);

    const [theatres, setTheatres] = useState([]);
    const [loadingTheatres, setLoadingTheatres] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [form, setForm] = useState({
        name: "",
        email: "",
        theatreId: "",
    });

    useEffect(() => {
        const loadTheatres = async () => {
            try {
                const response = await adminApi.getAllTheatres();

                setTheatres(
                    Array.isArray(response?.data) ? response.data : []
                );
            } catch (err) {
                setError(
                    err?.response?.data?.error?.message ||
                    "Unable to load theatres."
                );
            } finally {
                setLoadingTheatres(false);
            }
        };

        loadTheatres();

        return () => clearTimeout(redirectTimer.current);
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const name = form.name.trim();
        const email = form.email.trim().toLowerCase();

        if (!name) {
            setError("Enter the manager's full name.");
            return;
        }

        if (!email) {
            setError("Enter the manager's email address.");
            return;
        }

        if (!EMAIL_REGEX.test(email)) {
            setError("Enter a valid email address, like manager@example.com.");
            return;
        }

        if (!form.theatreId) {
            setError("Select a theatre for this manager.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");

            // createdBy is added by the backend from req.user.id
            const response = await adminApi.createManager({
                name,
                email,
                theatreId: Number(form.theatreId),
            });

            setSuccess(
                response?.message ||
                response?.data?.message ||
                "Theatre manager invitation sent successfully."
            );

            redirectTimer.current = setTimeout(() => {
                navigate("/admin/managers");
            }, 1500);
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to send the invitation. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const locked = submitting || Boolean(success);

    return (
        <div className="mgr-page mgr-narrow">

            <div className="mgr-header">
                <div>
                    <Link to="/admin/managers" className="mgr-crumb">
                        ← Managers
                    </Link>

                    <h1 className="mgr-title">Invite theatre manager</h1>

                    <p className="mgr-subtitle">
                        Send an invitation and assign the manager to
                        a theatre.
                    </p>
                </div>
            </div>

            <div className="mgr-card mgr-form-card">

                <div className="mgr-form-head">
                    <div className="mgr-form-icon">✉</div>

                    <div>
                        <h2>Manager information</h2>
                        <p>
                            The manager receives an email invitation
                            to join the assigned theatre.
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="mgr-alert mgr-alert-error" role="alert">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mgr-alert mgr-alert-success" role="status">
                        ✓ {success}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                    <div className="mgr-form-grid">

                        <div className="mgr-field">
                            <label htmlFor="name">
                                Full name <span className="mgr-required">*</span>
                            </label>

                            <input
                                id="name"
                                name="name"
                                type="text"
                                placeholder="Enter manager name"
                                value={form.name}
                                onChange={handleChange}
                                disabled={locked}
                                autoComplete="off"
                            />
                        </div>

                        <div className="mgr-field">
                            <label htmlFor="email">
                                Email address <span className="mgr-required">*</span>
                            </label>

                            <input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="manager@example.com"
                                value={form.email}
                                onChange={handleChange}
                                disabled={locked}
                                autoComplete="off"
                            />
                        </div>

                        <div className="mgr-field mgr-field-full">
                            <label htmlFor="theatreId">
                                Assign theatre <span className="mgr-required">*</span>
                            </label>

                            <select
                                id="theatreId"
                                name="theatreId"
                                value={form.theatreId}
                                onChange={handleChange}
                                disabled={loadingTheatres || locked}
                            >
                                <option value="">
                                    {loadingTheatres
                                        ? "Loading theatres..."
                                        : "Select a theatre"}
                                </option>

                                {theatres.map((theatre) => (
                                    <option key={theatre.id} value={theatre.id}>
                                        {theatre.name}
                                        {theatre.city ? ` — ${theatre.city}` : ""}
                                    </option>
                                ))}
                            </select>

                            {!loadingTheatres && theatres.length === 0 && (
                                <span className="mgr-hint">
                                    No theatres found. Create a theatre first.
                                </span>
                            )}
                        </div>

                    </div>

                    <div className="mgr-note">
                        The invitation link goes to the email above. The
                        manager finishes their account setup from that
                        email.
                    </div>

                    <div className="mgr-form-actions">
                        <Link to="/admin/managers" className="mgr-btn mgr-btn-secondary">
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="mgr-btn mgr-btn-primary"
                            disabled={locked}
                        >
                            {submitting && <span className="mgr-spinner" />}
                            {submitting ? "Sending..." : "Send invitation"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateManager;