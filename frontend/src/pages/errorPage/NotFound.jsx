
import { Link } from "react-router-dom";
import "./ErrorPages.css";
import { IoIosSearch } from "react-icons/io";

export default function NotFound() {
    return (
        <main className="error-page">
            <div className="error-card">
                <div className="error-icon notfound-icon">
                    <span><IoIosSearch/></span>
                </div>

                <p className="error-code">ERROR 404</p>

                <h1>Page Not Found</h1>

                <p className="error-description">
                    The page you're looking for doesn't
                    exist, may have been moved, or the
                    URL might be incorrect.
                </p>

                <div className="error-actions">
                    <button
                        className="error-primary-btn"
                        onClick={() => window.history.back()}
                    >
                        Go Back
                    </button>

                    <Link to="/" className="error-secondary-btn">
                        Go Home
                    </Link>
                </div>
            </div>
        </main>
    );
}
