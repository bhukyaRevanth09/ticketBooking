
import "./ErrorPages.css";
import { MdOutlineErrorOutline } from "react-icons/md";

export default function SomethingWentWrong({ error }) {
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <main className="error-page" role="alert">
      <div className="error-card">
        <div className="error-icon notfound-icon">
        <MdOutlineErrorOutline/>
        </div>

        <p className="error-code">UNEXPECTED ERROR</p>

        <h1>Something went wrong!</h1>

        <p className="error-description">
          Something unexpected happened while loading this page.
          Please try again.
        </p>

        <div className="error-actions">
          <button
            className="error-primary-btn"
            onClick={handleRetry}
          >
            Try Again
          </button>

          <a href="/" className="error-secondary-btn">
            Go Home
          </a>
        </div>

        {import.meta.env.DEV && error && (
          <pre>{String(error?.stack || error)}</pre>
        )}
      </div>
    </main>
  );
}
