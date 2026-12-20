import { useState } from "react";
import authApi from "../api/authApi";

const ResendOtp = () => {

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleResend = async () => {

        setLoading(true);
        setMessage("");
        setError("");

        try {

             const challengeToken = sessionStorage.getItem('challengeToken')

            const response =
                await authApi.resendOtp({
                 challengeToken
                });

            setMessage(
                response.message ||
                "OTP sent successfully"
            );

        } catch (error) {

            setError(
                error.response?.data?.error?.message ||
                "Failed to resend OTP"
            );

        } finally {

            setLoading(false);
        }
    };

    return (
        <div>

            <button
                type="button"
                onClick={handleResend}
                disabled={loading}
            >
                {loading
                    ? "Sending..."
                    : "Resend OTP"
                }
            </button>

            {message && <p>{message}</p>}

            {error && <p>{error}</p>}

        </div>
    );
};

export default ResendOtp;