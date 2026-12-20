import { useState } from "react";

// Add or remove walkways (walking gaps) for the whole screen.
// onSet(number, on) updates every seat with that number; it should throw on failure.
export default function WalkwayPanel({ gapNumbers, seatNumbers, onSet }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const maxNumber = Math.max(0, ...seatNumbers);

  const run = async (number, on) => {
    setBusy(true);
    setError("");
    try {
      await onSet(number, on);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "Could not update the walkway.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1) return setError("Enter a seat number, for example 5.");
    if (!seatNumbers.includes(n)) return setError(`No seat numbered ${n} exists yet.`);
    if (n >= maxNumber) return setError(`There is no seat after number ${n}, so there is nothing to separate.`);
    if (gapNumbers.includes(n)) return setError(`A walkway already exists after seat ${n}.`);
    if (await run(n, true)) setValue("");
  };

  return (
    <section className="sm-walkways" aria-label="Walkways">
      <div>
        <h2>Walkways</h2>
        <p>
          A walkway is a walking gap between seats. A walkway after seat 5 sits between
          A5 and A6 (and B5 and B6, and so on) in every row, so customers can see those seats are not side by side.
        </p>
        <div className="sm-chips">
          {gapNumbers.length === 0 && <span className="sm-chips-empty">No walkways yet</span>}
          {gapNumbers.map((n) => (
            <span key={n} className="sm-chip">
              After seat {n}
              <button onClick={() => run(n, false)} disabled={busy} aria-label={`Remove walkway after seat ${n}`}>&times;</button>
            </span>
          ))}
        </div>
      </div>

      <form className="sm-walkform" onSubmit={handleAdd} noValidate>
        <label className="sm-field">
          <span>Walkway after seat no.</span>
          <input type="number" min="1" placeholder="e.g. 5" value={value} onChange={(e) => { setValue(e.target.value); setError(""); }} disabled={busy} />
        </label>
        <button type="submit" className="sm-btn sm-btn--primary" disabled={busy || value === ""}>
          {busy ? "Saving..." : "Add walkway"}
        </button>
      </form>
      {error && <p className="sm-server-error sm-walkways-error" role="alert">{error}</p>}
    </section>
  );
}