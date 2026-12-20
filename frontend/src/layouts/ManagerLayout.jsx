import { Link, Outlet } from "react-router-dom";
import { PERMISSIONS, ROLES } from "../constrants/roles"; // Adjust path if needed

const ManagerLayout = () => {
    const user = JSON.parse(localStorage.getItem("user"));

    // Manager protection
    if (!user || user.role !== ROLES.THEATRE_MANAGER) {
        return null;
    }

    const hasPermission = (permission) => {
        return user.permissions?.includes(permission);
    };

    return (
        <div className="manager-layout">

            {/* Sidebar */}
            <aside className="manager-sidebar">

                <h2>Manager Panel</h2>

                <nav>

                    {/* Dashboard */}
                    <Link to="/manager">
                        Dashboards
                    </Link>

                    {/* My Theatre */}
                    {hasPermission(PERMISSIONS.THEATRE_READ) && (
                        <Link to="/manager/theatre">
                            My Theatre
                        </Link>
                    )}

                    {/* Screens */}
                    {hasPermission(PERMISSIONS.SCREEN_READ) && (
                        <Link to="/manager/screens">
                            Screens
                        </Link>
                    )}
            

                    {/* Shows */}
                    {hasPermission(PERMISSIONS.SHOW_READ) && (
                        <Link to="/manager/shows">
                            Shows
                        </Link>
                    )}

                    {/* Bookings */}
                    {hasPermission(PERMISSIONS.BOOKING_READ) && (
                        <Link to="/manager/bookings">
                            Bookings
                        </Link>
                    )}

                    {/* Profile */}
                    {hasPermission(PERMISSIONS.USER_READ) && (
                        <Link to="/manager/profile">
                            Profile
                        </Link>
                    )}

                </nav>

            </aside>

            {/* Main Area */}
            <div className="manager-main">

                {/* Navbar */}
                <header className="manager-header">

                    <div>
                        <h3>Theatre Manager</h3>
                    </div>

                    <div className="manager-user">

                        <span>
                            {user.email}
                        </span>

                        <span>
                            THEATRE MANAGER
                        </span>

                    </div>

                </header>

                {/* Content */}
                <main className="manager-content">
                    <Outlet />
                </main>

            </div>

        </div>
    );
};

export default ManagerLayout;