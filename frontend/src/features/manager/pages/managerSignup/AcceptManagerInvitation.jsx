import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

// TODO: change this import to the file where acceptManagerInvitation lives
import managerApi from '../../api/managerApi'
import "./AcceptManagerInvitation.css";

const MIN_PASSWORD_LENGTH = 8;

const AcceptManagerInvitation = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    // Invitation link format: /manager/accept-invitation?token=XXXX
    const token = searchParams.get("token") || "";

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!token) {
            setError("This invitation link is invalid or incomplete.");
            return;
        }

        if (password.length < MIN_PASSWORD_LENGTH) {
            setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");

            await managerApi.acceptManagerInvitation({ token, password });

            setSuccess(true);

            setTimeout(() => navigate("/login"), 2500);
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                err?.response?.data?.message ||
                "Unable to accept the invitation. The link may have expired."
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* ---------- Invalid link ---------- */
    if (!token) {
        return (
            <div className="ami-page">
                <div className="ami-card ami-center">
                    <div className="ami-icon ami-icon-error">!</div>
                    <h1 className="ami-title">Invalid invitation link</h1>
                    <p className="ami-subtitle">
                        This link is missing its invitation token. Please open the
                        link from your invitation email again, or ask the admin to
                        send a new invitation.
                    </p>
                    <Link to="/login" className="ami-btn ami-btn-secondary">
                        Go to login
                    </Link>
                </div>
            </div>
        );
    }

    /* ---------- Success ---------- */
    if (success) {
        return (
            <div className="ami-page">
                <div className="ami-card ami-center">
                    <div className="ami-icon ami-icon-success">✓</div>
                    <h1 className="ami-title">Invitation accepted</h1>
                    <p className="ami-subtitle">
                        Your manager account is ready. Redirecting you to login...
                    </p>
                    <Link to="/login" className="ami-btn ami-btn-primary">
                        Login now
                    </Link>
                </div>
            </div>
        );
    }

    /* ---------- Form ---------- */
    return (
        <div className="ami-page">
            <div className="ami-card">
                <div className="ami-brand">Bookora</div>

                <h1 className="ami-title">Accept manager invitation</h1>
                <p className="ami-subtitle">
                    Set a password to activate your theatre manager account.
                </p>

                {error && (
                    <div className="ami-alert" role="alert">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                    <div className="ami-field">
                        <label htmlFor="password">Password</label>

                        <div className="ami-input-wrap">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="At least 8 characters"
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={submitting}
                            />

                            <button
                                type="button"
                                className="ami-toggle"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>

                    <div className="ami-field">
                        <label htmlFor="confirmPassword">Confirm password</label>

                        <div className="ami-input-wrap">
                            <input
                                id="confirmPassword"
                                type={showPassword ? "text" : "password"}
                                placeholder="Re-enter your password"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={submitting}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="ami-btn ami-btn-primary ami-btn-block"
                        disabled={submitting}
                    >
                        {submitting && <span className="ami-spinner" />}
                        {submitting ? "Activating..." : "Accept invitation"}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AcceptManagerInvitation;