import { useState } from "react";
import { useNavigate } from "react-router-dom";

import authApi from "../api/authApi";

const VerifyOtpForm = () => {

    const navigate = useNavigate();

    const email =
        sessionStorage.getItem("verificationEmail");

    const challengeToken =
        sessionStorage.getItem("challengeToken");

    const [otp, setOtp] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {

        const value = e.target.value;

        // Allow numbers only
        if (!/^\d*$/.test(value)) {
            return;
        }

        // Maximum 6 digits
        if (value.length > 6) {
            return;
        }

        setOtp(value);
        setError("");
        setSuccess("");
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");

        if (!email || !challengeToken) {

            setError(
                "Verification session is missing. Please register again."
            );

            return;
        }

        if (otp.length !== 6) {

            setError(
                "Please enter a valid 6-digit OTP."
            );

            return;
        }

        setLoading(true);

        try {

            const response =
                await authApi.verifyOtp({
                    email,
                    otp,
                    challengeToken,
                });

            setSuccess(
                response.message ||
                "Email verified successfully."
            );

            // Remove temporary verification data
            sessionStorage.removeItem(
                "verificationEmail"
            );

            sessionStorage.removeItem(
                "challengeToken"
            );

            sessionStorage.removeItem(
                "otpExpiresIn"
            );

            // Redirect to login
            setTimeout(() => {
                navigate("/login");
            }, 1500);

        } catch (error) {

            setError(
                error.response?.data?.error?.message ||
                "OTP verification failed."
            );

        } finally {

            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>

            <div className="form-group">

                <label htmlFor="otp">
                    OTP
                </label>

                <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={handleChange}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                />

            </div>

            {error && (
                <p className="server-error">
                    {error}
                </p>
            )}

            {success && (
                <p className="success-message">
                    {success}
                </p>
            )}

            <button
                type="submit"
                disabled={loading}
            >
                {loading
                    ? "Verifying..."
                    : "Verify OTP"
                }
            </button>

        </form>
    );
};

export default VerifyOtpForm;