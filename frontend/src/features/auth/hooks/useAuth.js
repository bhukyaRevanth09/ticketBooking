// src/features/auth/hooks/useAuth.js

import { useState } from "react";
import authApi from "../api/authApi";

const useAuth = () => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);

    const login = async (data) => {

        setLoading(true);

        try {

            const response =
                await authApi.login(data);

            const accessToken =
                response.data?.accessToken;

            if (accessToken) {
                localStorage.setItem(
                    "accessToken",
                    accessToken
                );
            }

            setUser(response.data?.user || null);

            return response;

        } finally {

            setLoading(false);
        }
    };

    const logout = async () => {

        try {
            await authApi.logout();
        } finally {

            localStorage.removeItem(
                "accessToken"
            );

            setUser(null);
        }
    };

    return {
        user,
        loading,
        login,
        logout,
        isAuthenticated: !!user,
    };
};

export default useAuth;