import { Link, Outlet } from "react-router-dom";
import { PERMISSIONS, ROLES } from "../constrants/roles";


const AdminLayout = () => {

    const user = JSON.parse(localStorage.getItem("user"));

    // Admin protection
    if (!user || user.role !== ROLES.SUPER_ADMIN) {
        return null;
    }

    const hasPermission = (permission) => {
        return user.permissions?.includes(permission);
    };

    return (
        <div className="admin-layout">

            {/* Sidebar */}
            <aside className="admin-sidebar">

                <div className="admin-panel">    <Link to="/admin">
                        Admin Panel
                    </Link> </div>


                <nav>

                    {/* Dashboard */}
                    <Link to="/admin">
                        Dashboard
                    </Link>

                    {/* Users */}
                    {hasPermission(PERMISSIONS.USER_READ) && (
                        <Link to="/admin/users">
                            Users
                        </Link>
                    )}

                    {/* Theatres */}
                    {hasPermission(PERMISSIONS.THEATRE_READ) && (
                        <Link to="/admin/theatres">
                            Theatres
                        </Link>
                    )}

                    {/* Managers */}
                    {hasPermission(PERMISSIONS.MANAGER_READ) && (
                        <Link to="/admin/managers">
                            Managers
                        </Link>
                    )}

                    {/* Movies */}
                    {hasPermission(PERMISSIONS.MOVIE_READ) && (
                        <Link to="/admin/movies">
                            Movies
                        </Link>
                    )}

                  
                    {/* Shows */}
                    {hasPermission(PERMISSIONS.SHOW_READ) && (
                        <Link to="/admin/shows">
                            Shows
                        </Link>
                    )}

                    {/* Bookings */}
                    {hasPermission(PERMISSIONS.BOOKING_READ) && (
                        <Link to="/admin/bookings">
                            Bookings
                        </Link>
                    )}

                    {/* Reports */}
                    {hasPermission(PERMISSIONS.REPORT_READ) && (
                        <Link to="/admin/reports">
                            Reports
                        </Link>
                    )}
                    {hasPermission(PERMISSIONS.USER_READ) && (
                        <Link to="/admin/profile">
                            Profile
                        </Link>
                    )}

                </nav>

            </aside>


            {/* Right Side */}
            <div className="admin-main">

                {/* Navbar */}
                <header className="admin-header">

                    <div>
                        <h3>Admin Dashboard</h3>
                    </div>

                    <div className="admin-user">

                        <span>
                            {user.email}
                        </span>

                        <span>
                            SUPER ADMIN
                        </span>

                    </div>

                </header>


                {/* Content */}
                <main className="admin-content">
                    <Outlet />
                </main>

            </div>

        </div>
    );
};

export default AdminLayout;