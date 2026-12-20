import { Navigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import { ROLES, ROLE_DASHBOARDS } from "../constrants/roles";

const PublicRoleRoute = () => {
    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user"));
    } catch {
        user = null;
    }

    // Guests can access public pages.
    if (!user) {
        return <MainLayout />;
    }

    // Only normal users can access public user layout.
    if (user.role === ROLES.USER) {
        return <MainLayout />;
    }

    // Admin / Manager / Event Manager
    const dashboard = ROLE_DASHBOARDS[user.role];

    if (dashboard) {
        return <Navigate to={dashboard} replace />;
    }

    return <Navigate to="/login" replace />;
};

export default PublicRoleRoute;