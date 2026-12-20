import { useEffect, useState } from "react";
import { SEAT_TYPES, isValidRow } from "../Seatconfig";

// defaults: optional { row, number, type } when opened from an empty slot on the map
export default function CreateSeatModal({ defaults, existingKeys, remaining, onClose, onSubmit }) {
  const [values, setValues] = useState({
    row: defaults?.row ?? "",
    number: defaults?.number ?? "",
    type: defaults?.type ?? "regular",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const row = String(values.row).trim().toUpperCase();
    const number = Number(values.number);
    const found = {};

    if (!isValidRow(row)) found.row = "Enter 1 to 3 letters, e.g. A.";
    if (!Number.isInteger(number) || number < 1 || number > 200)
      found.number = "Enter a whole number from 1 to 200.";
    if (!found.row && !found.number && existingKeys.has(`${row}-${number}`))
      found.number = `Seat ${row}${number} already exists.`;
    if (remaining < 1) found.row = "This screen has reached its seat capacity.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setServerError("");
    try {
      await onSubmit({ seatRow: row, seatNumber: number, seatType: values.type });
    } catch (err) {
      setServerError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          "Could not create the seat."
      );
      setSaving(false);
    }
  };

  return (
    <div className="sm-overlay" onClick={saving ? undefined : onClose}>
      <form
        className="sm-modal sm-modal--sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sm-add-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <h3 id="sm-add-title">Add a seat</h3>
        <p className="sm-modal-sub">The seat label is built from the row and number, for example A5.</p>

        <div className="sm-form">
          <label className="sm-field">
            <span>Row</span>
            <input
              name="row"
              value={values.row}
              onChange={handleChange}
              placeholder="A"
              maxLength={3}
              aria-invalid={Boolean(errors.row)}
              disabled={saving}
              autoFocus={!defaults}
            />
            {errors.row && <small className="sm-field-error">{errors.row}</small>}
          </label>
          <label className="sm-field">
            <span>Seat number</span>
            <input
              name="number"
              type="number"
              min="1"
              value={values.number}
              onChange={handleChange}
              placeholder="5"
              aria-invalid={Boolean(errors.number)}
              disabled={saving}
            />
            {errors.number && <small className="sm-field-error">{errors.number}</small>}
          </label>
          <label className="sm-field sm-field--full">
            <span>Category</span>
            <select
              name="type"
              value={values.type}
              onChange={handleChange}
              disabled={saving}
              autoFocus={Boolean(defaults)}
            >
              {SEAT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {serverError && (
          <p className="sm-server-error" role="alert">
            {serverError}
          </p>
        )}

        <div className="sm-modal-actions">
          <button type="button" className="sm-btn" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="sm-btn sm-btn--primary" disabled={saving}>
            {saving ? "Creating..." : "Create seat"}
          </button>
        </div>
      </form>
    </div>
  );
}