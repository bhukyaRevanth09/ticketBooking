
import "./ErrorPages.css";
import { MdOutlineErrorOutline } from "react-icons/md";

export default function ServerError({
  message = "Our server is temporarily unavailable. Please try again later.",
  onRetry,
}) {
  return (
    <main className="error-page" role="alert">
      <div className="error-card">
        <div className="error-icon unauthorized-icon">
          <MdOutlineErrorOutline/>
        </div>

        <p className="error-code">SERVER ERROR · 500</p>

        <h1>Server Error</h1>

        <p className="error-description">
          {message}
        </p>

        <div className="error-actions">
          <button
            className="error-primary-btn"
            onClick={onRetry || (() => window.location.reload())}
          >
            Try Again
          </button>

          <a href="/" className="error-secondary-btn">
            Go Home
          </a>
        </div>
      </div>
    </main>
  );
}
