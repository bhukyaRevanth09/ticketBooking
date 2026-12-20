import { Navigate, Outlet, useLocation } from "react-router-dom";

const ProtectedRoute = ({ allowedRoles }) => {

    const location = useLocation();

    const accessToken = localStorage.getItem("accessToken");

    // 1. Not logged in
    if (!accessToken) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    // 2. Role check (only runs when allowedRoles is passed)
    if (allowedRoles) {

        let user = null;

        try {
            user = JSON.parse(localStorage.getItem("user"));
        } catch {
            user = null;
        }

        // Token exists but user data is missing or broken
        if (!user) {
            return (
                <Navigate
                    to="/login"
                    replace
                    state={{ from: location }}
                />
            );
        }

        // Logged in, but wrong role
        if (!allowedRoles.includes(user.role)) {
            return <Navigate to="/login" replace />;
        }
    }

    return <Outlet />;
};

export default ProtectedRoute;