
import { Link } from "react-router-dom";
import "./ErrorPages.css";
import { FaLock } from "react-icons/fa";

export default function Unauthorized() {
    return (
        <main className="error-page">
            <div className="error-card">
                <div className="error-icon unauthorized-icon">
                    <span><FaLock/></span>
                </div>

                <p className="error-code">ERROR 403</p>

                <h1>Access Denied</h1>

                <p className="error-description">
                    Sorry, you don't have permission to
                    access this page. Please use your
                    authorized account.
                </p>

                <div className="error-actions">
                    <button
                        className="error-primary-btn"
                        onClick={() => window.history.back()}
                    >
                        Go Back
                    </button>

                    <Link to="/" className="error-secondary-btn">
                        Home
                    </Link>
                </div>
            </div>
        </main>
    );
}
