import { useState } from "react";

export default function DeleteScreenModal({ screen, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleDelete = async () => {
    setBusy(true);
    setServerError("");
    try {
      await onConfirm();
    } catch (err) {
      setServerError(err.response?.data?.message || "Could not delete the screen.");
      setBusy(false);
    }
  };

  return (
    <div className="ms-overlay" onClick={busy ? undefined : onClose}>
      <div className="ms-modal ms-modal-sm" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>Delete {screen.name}?</h3>
        <p className="ms-modal-sub">
          This permanently removes the screen. A screen that has seats or shows may not be deletable;
          deactivate it instead if you only want to stop using it.
        </p>
        {serverError && <p className="ms-server-error" role="alert">{serverError}</p>}
        <div className="ms-modal-actions">
          <button className="ms-btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="ms-btn ms-btn-solid-danger" onClick={handleDelete} disabled={busy}>
            {busy ? "Deleting..." : "Delete screen"}
          </button>
        </div>
      </div>
    </div>
  );
}