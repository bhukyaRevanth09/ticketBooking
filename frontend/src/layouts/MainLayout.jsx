import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";

const MainLayout = () => {
    return (
        <div className="main-layout">

            {/* Navbar (renders its own <header> + <nav>) */}
            <Navbar />

            {/* Page Content */}
            <main className="main-content">
                <Outlet />
            </main>

            {/* Footer */}
            <footer className="main-footer">
                <p>
                    © 2026 Ticket Booking. All rights reserved.
                </p>
            </footer>

        </div>
    );
};

export default MainLayout;