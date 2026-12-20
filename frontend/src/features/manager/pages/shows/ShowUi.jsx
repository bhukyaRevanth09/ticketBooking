import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { STATUS_LABEL } from "./ShowUtils";

export function StatusBadge({ status }) {
    return (
        <span className={`ms-badge ms-badge--${status}`}>
            <i aria-hidden="true" />
            {STATUS_LABEL[status] || status}
        </span>
    );
}

export function Poster({ url, title = "", className = "" }) {
    const [failed, setFailed] = useState(false);

    if (!url || failed) {
        return (
            <div className={`ms-poster ms-poster--empty ${className}`} aria-hidden="true">
                {(title.trim().charAt(0) || "?").toUpperCase()}
            </div>
        );
    }

    return (
        <img
            className={`ms-poster ${className}`}
            src={url}
            alt={`${title} poster`}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
}

export function Toast({ toast, onClose }) {
    useEffect(() => {
        if (!toast) return undefined;
        const t = setTimeout(onClose, 3500);
        return () => clearTimeout(t);
    }, [toast, onClose]);

    if (!toast) return null;

    return createPortal(
        <div className="ms-portal">
            <div className={`ms-toast ms-toast--${toast.type}`} role="status">
                {toast.message}
            </div>
        </div>,
        document.body
    );
}


export function Modal({ title, subtitle, onClose, size = "normal", children }) {
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();

        document.addEventListener("keydown", onKey);
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = "";
        };
    }, [onClose]);

    return createPortal(
        <div className="ms-portal">
            <div
                className="ms-show-overlay"
                onMouseDown={onClose}
            >
                <div
                    className={`ms-show-modal ${
                        size === "wide" ? "ms-show-modal--wide" : ""
                    }`}
                    role="dialog"
                    aria-modal="true"
                    aria-label={title}
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <header className="ms-show-modal__head">
                        <div>
                            <h2>{title}</h2>
                            {subtitle && <p>{subtitle}</p>}
                        </div>

                        <button
                            type="button"
                            className="ms-icon-btn"
                            onClick={onClose}
                            aria-label="Close"
                        >
                            ✕
                        </button>
                    </header>

                    {children}
                </div>
            </div>
        </div>,
        document.body
    );
}
