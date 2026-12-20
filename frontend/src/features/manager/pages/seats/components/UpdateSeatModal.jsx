import { useEffect, useState } from "react";
import { SEAT_TYPES, labelFor } from "../Seatconfig";

export default function UpdateSeatModal({ seat, onClose, onChangeType, onToggleStatus, onRequestDelete }) {
  const [type, setType] = useState(seat.type);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const isActive = seat.status === "active";

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  const run = async (key, fn) => {
    setBusy(key);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Try again.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="sm-overlay" onClick={busy ? undefined : onClose}>
      <div className="sm-modal sm-modal--sm" role="dialog" aria-modal="true" aria-labelledby="sm-seat-title" onClick={(e) => e.stopPropagation()}>
        <div className="sm-modal-head">
          <div>
            <h3 id="sm-seat-title">Seat {seat.label}</h3>
            <p className="sm-modal-sub">Row {seat.row} &middot; Number {seat.number} &middot; {labelFor(seat.type)}</p>
          </div>
          <span className={`sm-badge ${isActive ? "is-active" : "is-inactive"}`}>
            <i className="sm-dot" />{isActive ? "Active" : "Inactive"}
          </span>
        </div>

        <label className="sm-field">
          <span>Seat type</span>
          <select value={type} onChange={(e) => setType(e.target.value)} disabled={Boolean(busy)}>
            {SEAT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <button
          className="sm-btn sm-btn--primary sm-block"
          disabled={Boolean(busy) || type === seat.type}
          onClick={() => run("type", () => onChangeType(seat, type))}
        >
          {busy === "type" ? "Saving..." : "Save seat type"}
        </button>

        <div className="sm-divider" />

        <p className="sm-hint">
          {isActive
            ? "Deactivate this seat to take it out of sale, for example a broken seat."
            : "This seat is out of sale. Activate it to make it bookable again."}
        </p>
        <button className="sm-btn sm-block" disabled={Boolean(busy)} onClick={() => run("status", () => onToggleStatus(seat))}>
          {busy === "status" ? "Updating..." : isActive ? "Deactivate seat" : "Activate seat"}
        </button>

        {error && <p className="sm-server-error" role="alert">{error}</p>}

        <div className="sm-divider" />

        <div className="sm-modal-actions sm-modal-actions--split">
          <button className="sm-btn sm-btn--danger" disabled={Boolean(busy)} onClick={() => onRequestDelete(seat)}>Delete seat</button>
          <button className="sm-btn" onClick={onClose} disabled={Boolean(busy)}>Close</button>
        </div>
      </div>
    </div>
  );
}