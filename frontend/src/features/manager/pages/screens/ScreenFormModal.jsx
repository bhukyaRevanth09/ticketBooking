import { useEffect, useState, useMemo } from "react";
import { FIELDS } from "./Screenconfig";

export default function ScreenFormModal({ screen, onClose, onSubmit }) {
  const isEdit = Boolean(screen);

  const initial = useMemo(
    () =>
      Object.fromEntries(
        FIELDS.map((f) => [f.name, screen?.[f.name] ?? f.default ?? ""])
      ),
    [screen]
  );
  const [values, setValues] = useState(initial);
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

  const validate = () => {
    const found = {};
    FIELDS.forEach((f) => {
      const v = String(values[f.name]).trim();
      if (f.required && !v) {
        found[f.name] = `${f.label} is required.`;
      } else if (f.type === "number" && v) {
        const n = Number(v);
        if (!Number.isInteger(n) || n < f.min || n > f.max)
          found[f.name] = `Enter a whole number from ${f.min} to ${f.max}.`;
      } else if (f.type === "text" && v.length > f.max) {
        found[f.name] = `Maximum ${f.max} characters.`;
      }
    });
    return found;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    // create: send every filled field. edit: send only what changed.
    const payload = {};
    FIELDS.forEach((f) => {
      const v = String(values[f.name]).trim();
      const changed = v !== String(initial[f.name]).trim();
      if (isEdit ? changed : v !== "") {
        payload[f.name] = f.type === "number" ? Number(v) : v;
      }
    });
    if (isEdit && Object.keys(payload).length === 0) return onClose();

    setSaving(true);
    setServerError("");
    try {
      await onSubmit(payload);
    } catch (err) {
       
      setServerError(err.response.data.error.message || "Could not save the screen.");
      setSaving(false);
    }
  };

  return (
    <div className="ms-overlay" onClick={saving ? undefined : onClose}>
      <form
        className="ms-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ms-form-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <h3 id="ms-form-title">{isEdit ? "Edit screen" : "Add a new screen"}</h3>
        <p className="ms-modal-sub">
          {isEdit ? "Update the details of this screen." : "Create a screen, then set up its seats."}
        </p>

        <div className="ms-form">
          {FIELDS.map((f) => (
            <label key={f.name} className={`ms-field ${f.full ? "ms-field-full" : ""}`}>
              <span>{f.label}{f.required && <b aria-hidden="true"> *</b>}</span>

              {f.type === "select" ? (
                <select
                  name={f.name}
                  value={values[f.name]}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors[f.name])}
                  disabled={saving}
                >
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  name={f.name}
                  type={f.type === "number" ? "number" : "text"}
                  inputMode={f.type === "number" ? "numeric" : undefined}
                  min={f.min}
                  value={values[f.name]}
                  onChange={handleChange}
                  placeholder={f.placeholder}
                  list={f.list ? `ms-list-${f.name}` : undefined}
                  aria-invalid={Boolean(errors[f.name])}
                  disabled={saving}
                  autoFocus={f.name === "name"}
                />
              )}

              {f.list && (
                <datalist id={`ms-list-${f.name}`}>
                  {f.list.map((o) => <option key={o} value={o} />)}
                </datalist>
              )}
              {errors[f.name] && <small className="ms-field-error">{errors[f.name]}</small>}
            </label>
          ))}
        </div>

        {serverError && <p className="ms-server-error" role="alert">{serverError}</p>}

        <div className="ms-modal-actions">
          <button type="button" className="ms-btn" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="ms-btn ms-btn-primary" disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Save changes" : "Create screen"}
          </button>
        </div>
      </form>
    </div>
  );
}