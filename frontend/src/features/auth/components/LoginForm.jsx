// src/features/auth/components/LoginForm.jsx

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import authApi from "../api/authApi";
import { validateLogin } from "../authSchema";
import { ROLES, ROLE_DASHBOARDS } from "../../../constrants/roles";
import {
    getPostAuthRedirect,
    clearPendingBooking,
} from "../../payment/hooks/bookingRedirect";

import "./LoginForm.css";

const LoginForm = () => {

    const navigate = useNavigate();
    const location = useLocation();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setServerError("");

        const validationErrors = validateLogin(formData);

        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        setErrors({});
        setLoading(true);

        try {
            const response = await authApi.login(formData);

            // Works whether the data is at response.data or response.data.data
            const loginData = response.data?.data ?? response.data;

            const {
                accessToken,
                id,
                name,
                email,
                role,
                permissions,
            } = loginData;

            // 1. Save token and user
            localStorage.setItem("accessToken", accessToken);

            localStorage.setItem(
                "user",
                JSON.stringify({ id, name, email, role, permissions })
            );

            // 2. Decide where to go
            const dashboardPath = ROLE_DASHBOARDS[role];

            if (!dashboardPath) {
                localStorage.removeItem("accessToken");
                localStorage.removeItem("user");
                setServerError("Invalid user role");
                return;
            }

            // Normal users go back to what they were doing, including a
            // booking in progress (seats are restored on the summary page).
            // Admins and managers always go to their own dashboard.
            if (role === ROLES.USER) {
                const { to, state } = getPostAuthRedirect(
                    location,
                    dashboardPath
                );

                navigate(to, { replace: true, state });
            } else {
                clearPendingBooking();
                navigate(dashboardPath, { replace: true });
            }

        } catch (error) {
            setServerError(
                error.response?.data?.error?.message || "Login failed"
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <form className="login-form" onSubmit={handleSubmit}>

            {/* Email */}
            <div className="form-group">
                <label htmlFor="email">Email</label>

                <input
                    id="email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter email"
                    autoComplete="email"
                />

                {errors.email && (
                    <p className="field-error">{errors.email}</p>
                )}
            </div>

            {/* Password */}
            <div className="form-group">
                <label htmlFor="password">Password</label>

                <div className="password-wrapper">
                    <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Enter password"
                        autoComplete="current-password"
                    />

                    <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowPassword((previous) => !previous)}
                        aria-label={
                            showPassword ? "Hide password" : "Show password"
                        }
                    >
                        {showPassword ? "🙈" : "👁️"}
                    </button>
                </div>

                {errors.password && (
                    <p className="field-error">{errors.password}</p>
                )}
            </div>

            {/* Server Error */}
            {serverError && (
                <p className="server-error">{serverError}</p>
            )}

            {/* Submit */}
            <button
                type="submit"
                className="login-button"
                disabled={loading}
            >
                {loading ? "Logging in..." : "Login"}
            </button>

            {/* Register Navigation (keeps the booking "from" state) */}
            <p className="auth-navigation">
                Don't have an account?{" "}
                <Link
                    to="/register"
                    state={location.state}
                    className="auth-navigation-link"
                >
                    Register
                </Link>
            </p>

        </form>
    );
};

export default LoginForm;