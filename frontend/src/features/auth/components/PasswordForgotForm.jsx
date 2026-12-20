// src/features/auth/components/ForgotPasswordForm.jsx

import { useState } from "react";
import "./PasswordForgotForm.css"

const ForgotPasswordForm = () => {

    const [email, setEmail] = useState("");

    const handleSubmit = (e) => {

        e.preventDefault();


    };

    return (
        <form onSubmit={handleSubmit}>

            <label>Email</label>

            <input
                type="email"
                value={email}
                onChange={(e) =>
                    setEmail(e.target.value)
                }
                placeholder="Enter your email"
                required
            />

            <button type="submit">
                Send Reset Link
            </button>

        </form>
    );
};

export default ForgotPasswordForm;