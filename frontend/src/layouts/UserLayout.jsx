import { NavLink, Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";

import "./Layout.css";

const UserLayout = () => {


    const linkClass = ({ isActive }) =>
        isActive ? "user-side-link active" : "user-side-link";

    return (
        <div className="user-layout">

       
            <div className="user-body">

                {/* Account sidebar */}
                <aside className="user-sidebar">

                    <h3 className="user-sidebar-title">My Account</h3>

                    <nav className="user-sidebar-nav">

                        <NavLink to="/bookings" className={linkClass}>
                            My Booking
                        </NavLink>

                        <NavLink to="/profile" className={linkClass}>
                            Profile
                        </NavLink>

                    </nav>

                </aside>

                {/* Page content */}
                <main className="user-content">
                    <Outlet />
                </main>

            </div>

            {/* Footer */}
           <footer className="main-footer">
    <p>© {new Date().getFullYear()} Bookora. All rights reserved.</p>
              </footer>

        </div>
    );
};

export default UserLayout;