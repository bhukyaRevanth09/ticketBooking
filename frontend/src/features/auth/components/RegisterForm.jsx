// src/features/auth/components/RegisterForm.jsx

import { useState } from "react";

import { useNavigate, useLocation, Link } from "react-router-dom";

import authApi from "../api/authApi";
import { validateRegister } from "../authSchema";
import "./RegisterForm.css";

const RegisterForm = () => {

    const navigate = useNavigate();
    const location = useLocation();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [loading, setLoading] = useState(false);

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        // Clear field error when user starts correcting it
        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setServerError("");
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        setServerError("");

        const validationErrors = validateRegister(formData);

        // Confirm password validation
        if (formData.password !== formData.confirmPassword) {
            validationErrors.confirmPassword =
                "Passwords do not match";
        }

        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        setErrors({});
        setLoading(true);

        try {

            // Do not send confirmPassword to backend
            const signupData = {
                name: formData.name,
                email: formData.email,
                password: formData.password,
            };

            const response = await authApi.signup(signupData);

            const {
                challengeToken,
                expiresIn
            } = response.data;

            sessionStorage.setItem(
                "verificationEmail",
                formData.email
            );

            sessionStorage.setItem(
                "challengeToken",
                challengeToken
            );

            sessionStorage.setItem(
                "otpExpiresIn",
                String(expiresIn)
            );

            // A booking in progress is kept in sessionStorage, so it
            // survives this step and is restored after login.
            navigate("/verify-otp");

        } catch (error) {

            setServerError(
                error.response?.data?.error?.message ||
                "Registration failed"
            );

        } finally {

            setLoading(false);
        }
    };

    return (
        <form
            className="register-form"
            onSubmit={handleSubmit}
        >

            {/* Name */}
            <div className="form-group">

                <label htmlFor="name">
                    Name
                </label>

                <input
                    id="name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your name"
                    autoComplete="name"
                />

                {errors.name && (
                    <p className="field-error">
                        {errors.name}
                    </p>
                )}

            </div>


            {/* Email */}
            <div className="form-group">

                <label htmlFor="email">
                    Email
                </label>

                <input
                    id="email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    autoComplete="email"
                />

                {errors.email && (
                    <p className="field-error">
                        {errors.email}
                    </p>
                )}

            </div>


            {/* Password */}
            <div className="form-group">

                <label htmlFor="password">
                    Password
                </label>

                <div className="password-wrapper">

                    <input
                        id="password"
                        type={
                            showPassword
                                ? "text"
                                : "password"
                        }
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Enter your password"
                        autoComplete="new-password"
                    />

                    <button
                        type="button"
                        className="password-toggle"
                        onClick={() =>
                            setShowPassword(
                                (previous) => !previous
                            )
                        }
                        aria-label={
                            showPassword
                                ? "Hide password"
                                : "Show password"
                        }
                    >
                        {showPassword ? "🙈" : "👁️"}
                    </button>

                </div>

                {errors.password && (
                    <p className="field-error">
                        {errors.password}
                    </p>
                )}

            </div>


            {/* Confirm Password */}
            <div className="form-group">

                <label htmlFor="confirmPassword">
                    Re-enter Password
                </label>

                <div className="password-wrapper">

                    <input
                        id="confirmPassword"
                        type={
                            showConfirmPassword
                                ? "text"
                                : "password"
                        }
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="Re-enter your password"
                        autoComplete="new-password"
                    />

                    <button
                        type="button"
                        className="password-toggle"
                        onClick={() =>
                            setShowConfirmPassword(
                                (previous) => !previous
                            )
                        }
                        aria-label={
                            showConfirmPassword
                                ? "Hide password"
                                : "Show password"
                        }
                    >
                        {showConfirmPassword
                            ? "🙈"
                            : "👁️"}
                    </button>

                </div>

                {errors.confirmPassword && (
                    <p className="field-error">
                        {errors.confirmPassword}
                    </p>
                )}

            </div>


            {/* Server Error */}
            {serverError && (
                <p className="server-error">
                    {serverError}
                </p>
            )}


            {/* Submit */}
            <button
                type="submit"
                className="register-button"
                disabled={loading}
            >
                {loading
                    ? "Creating account..."
                    : "Register"
                }
            </button>

            {/* Login Navigation (keeps the booking "from" state) */}
            <p className="auth-navigation">
                Already have an account?{" "}
                <Link
                    to="/login"
                    state={location.state}
                    className="auth-navigation-link"
                >
                    Login
                </Link>
            </p>

        </form>
    );
};

export default RegisterForm;