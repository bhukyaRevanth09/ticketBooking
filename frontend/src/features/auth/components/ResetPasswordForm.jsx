// src/features/auth/components/ResetPasswordForm.jsx

import { useState } from "react";
import './ResetPasswordForm.css'

const ResetPasswordForm = () => {

    const [formData, setFormData] = useState({
        password: "",
        confirmPassword: "",
    });

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = (e) => {

        e.preventDefault();

        if (
            formData.password !==
            formData.confirmPassword
        ) {
            return;
        }


    };

    return (
        <form onSubmit={handleSubmit}>

            <input
                type="password"
                name="password"
                placeholder="New password"
                value={formData.password}
                onChange={handleChange}
            />

            <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm password"
                value={formData.confirmPassword}
                onChange={handleChange}
            />

            <button type="submit">
                Reset Password
            </button>

        </form>
    );
};

export default ResetPasswordForm;