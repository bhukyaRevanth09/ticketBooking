import { useState } from "react";

// Movie poster with a lettered fallback when there is no image or it fails to load
export function Poster({ url, title = "" }) {
    const [failed, setFailed] = useState(false);

    if (!url || failed) {
        return (
            <div className="th-poster th-poster--empty" aria-hidden="true">
                {(title.trim().charAt(0) || "?").toUpperCase()}
            </div>
        );
    }

    return (
        <img
            className="th-poster"
            src={url}
            alt={`${title} poster`}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
}

export function StateBox({ title, message, action, onAction }) {
    return (
        <div className="th-state">
            <h3>{title}</h3>
            {message && <p>{message}</p>}
            {action && (
                <button type="button" className="th-btn th-btn--primary" onClick={onAction}>
                    {action}
                </button>
            )}
        </div>
    );
}