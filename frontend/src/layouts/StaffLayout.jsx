import { Outlet } from "react-router-dom";

const StaffLayout = () => {
    return (
        <div className="staff-layout">

            {/* Sidebar */}
            <aside className="staff-sidebar">

                <h2>Staff Panel</h2>

                <nav>

                    <a href="/staff">
                        Dashboard
                    </a>

                    <a href="/bookings">
                        Bookings
                    </a>

                    <a href="/tickets">
                        Tickets
                    </a>

                </nav>

            </aside>

            {/* Main Area */}
            <div className="staff-main">

                <header className="staff-header">
                    <h3>Staff Dashboard</h3>
                </header>

                <main className="staff-content">
                    <Outlet />
                </main>

            </div>

        </div>
    );
};

export default StaffLayout;