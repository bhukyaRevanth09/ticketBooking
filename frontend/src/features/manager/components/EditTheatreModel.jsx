import { useState } from "react";
import managerApi from "../api/managerApi";

// Fields a manager is allowed to edit (status is changed only by the status endpoint)
const FIELDS = [
  { name: "name", label: "Theatre name", full: true },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "pincode", label: "Pincode", inputMode: "numeric" },
  { name: "address", label: "Address", full: true },
  { name: "city", label: "City" },
  { name: "state", label: "State" },
  { name: "latitude", label: "Latitude", inputMode: "decimal" },
  { name: "longitude", label: "Longitude", inputMode: "decimal" },
];

const toForm = (t) =>
  Object.fromEntries(FIELDS.map((f) => [f.name, t?.[f.name] ?? ""]));

function validate(v) {
  const e = {};
  if (!v.name.trim()) e.name = "Theatre name is required.";
  if (v.phone && !/^\d{7,15}$/.test(v.phone.trim())) e.phone = "Enter digits only (7 to 15).";
  if (v.pincode && !/^\d{6}$/.test(String(v.pincode).trim())) e.pincode = "Pincode must be 6 digits.";
  if (!v.address.trim()) e.address = "Address is required.";
  if (!v.city.trim()) e.city = "City is required.";
  if (!v.state.trim()) e.state = "State is required.";
  if (v.latitude !== "" && !(Number(v.latitude) >= -90 && Number(v.latitude) <= 90))
    e.latitude = "Latitude must be between -90 and 90.";
  if (v.longitude !== "" && !(Number(v.longitude) >= -180 && Number(v.longitude) <= 180))
    e.longitude = "Longitude must be between -180 and 180.";
  return e;
}

export default function EditTheatreModal({ theatre, onClose, onSaved }) {
  const [values, setValues] = useState(() => toForm(theatre));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: undefined }));
  };

  const handleSubmit = async () => {
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    // send only the fields that changed
    const initial = toForm(theatre);
    const changes = {};
    FIELDS.forEach(({ name }) => {
      if (String(values[name]).trim() !== String(initial[name]).trim()) {
        changes[name] = String(values[name]).trim();
      }
    });
    if (Object.keys(changes).length === 0) return onClose();

    setSaving(true);
    setServerError("");
    try {
      const res = await managerApi.updateTheatre(theatre.id, changes);
      // use the server's version if it returns the theatre, otherwise our changes
      onSaved({ ...changes, ...(res?.data && typeof res.data === "object" ? res.data : {}) });
    } catch (err) {
      setServerError(err.response?.data?.message || "Could not update the theatre.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-overlay" onClick={saving ? undefined : onClose}>
      <div
        className="mt-modal mt-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-theatre-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="edit-theatre-title">Edit theatre details</h3>

        <div className="mt-form">
          {FIELDS.map((f) => (
            <label key={f.name} className={`mt-field ${f.full ? "mt-field-full" : ""}`}>
              <span>{f.label}</span>
              <input
                name={f.name}
                type={f.type || "text"}
                inputMode={f.inputMode}
                value={values[f.name]}
                onChange={handleChange}
                aria-invalid={Boolean(errors[f.name])}
                disabled={saving}
              />
              {errors[f.name] && <small className="mt-field-error">{errors[f.name]}</small>}
            </label>
          ))}
        </div>

        {serverError && <p className="mt-field-error mt-server-error" role="alert">{serverError}</p>}

        <div className="mt-modal-actions">
          <button className="mt-btn" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="mt-btn mt-btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}