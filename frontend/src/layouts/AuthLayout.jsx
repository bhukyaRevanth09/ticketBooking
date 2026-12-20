import { Outlet, useNavigate } from "react-router-dom";

const AuthLayout = () => {
    const navigate = useNavigate();

    return (
        <div className="auth-layout">

            <div className="auth-container">

                {/* Back Button */}
                <button
                    type="button"
                    className="back-button"
                    onClick={() => navigate('/')}
                >
                    ← Back
                </button>

                {/* Logo / Brand */}
                <div className="auth-header">
                    <h1>Ticket Booking</h1>
                    <p>Book your tickets easily</p>
                </div>

                {/* Auth Page */}
                <div className="auth-content">
                    <Outlet />
                </div>

            </div>

        </div>
    );
};

export default AuthLayout;