import { useEffect, useState } from "react";

export default function DeleteSeatModal({ seat, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  const handleDelete = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm(seat);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete the seat.");
      setBusy(false);
    }
  };

  return (
    <div className="sm-overlay" onClick={busy ? undefined : onClose}>
      <div className="sm-modal sm-modal--sm" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>Delete seat {seat.label}?</h3>
        <p className="sm-modal-sub">
          This permanently removes the seat. A seat that already has bookings may not be deletable;
          deactivate it instead if you only want to stop selling it.
        </p>
        {error && <p className="sm-server-error" role="alert">{error}</p>}
        <div className="sm-modal-actions">
          <button className="sm-btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="sm-btn sm-btn--solid-danger" onClick={handleDelete} disabled={busy}>
            {busy ? "Deleting..." : "Delete seat"}
          </button>
        </div>
      </div>
    </div>
  );
}