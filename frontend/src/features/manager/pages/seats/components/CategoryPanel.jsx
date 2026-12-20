import { useMemo, useState } from "react";
import { SEAT_TYPES, labelFor, isValidRow } from "../Seatconfig";

// Sets the seat category for a range of rows (for example A to E = Regular).
// onApply(fromRow, toRow, seatType) must throw on failure.
export default function CategoryPanel({ rows, onApply }) {
  const [from, setFrom] = useState(rows[0]?.row ?? "A");
  const [to, setTo] = useState(rows[rows.length - 1]?.row ?? "A");
  const [type, setType] = useState("regular");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // merge neighbouring rows with the same category: A-E Regular, F-J Premium
  const bands = useMemo(() => {
    const out = [];
    rows.forEach(({ row, seats }) => {
      const set = [...new Set(seats.map((s) => s.type))];
      const value = set.length === 1 ? set[0] : "mixed";
      const prev = out[out.length - 1];
      if (prev && prev.value === value) prev.to = row;
      else out.push({ from: row, to: row, value });
    });
    return out;
  }, [rows]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const a = from.trim().toUpperCase();
    const b = to.trim().toUpperCase();
    if (!isValidRow(a) || !isValidRow(b)) return setError("Enter row letters, for example A and E.");

    setBusy(true);
    setError("");
    try {
      await onApply(a, b, type);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          "Could not update the rows."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sm-pricing" aria-label="Seat categories">
      <div className="sm-pricing-info">
        <h2>Seat categories</h2>
        <p>
          Group rows into categories, for example A–E Regular and F–J Premium. Ticket prices are set
          per category when you schedule a show.
        </p>
        <div className="sm-bands">
          {bands.map((b) => (
            <span key={`${b.from}-${b.to}`} className={`sm-band sm-band--${b.value}`}>
              <b>{b.from === b.to ? `Row ${b.from}` : `Rows ${b.from}–${b.to}`}</b>
              <em>{b.value === "mixed" ? "Mixed" : labelFor(b.value)}</em>
            </span>
          ))}
        </div>
      </div>

      <form className="sm-priceform" onSubmit={handleSubmit} noValidate>
        <label className="sm-field">
          <span>From row</span>
          <input value={from} maxLength={3} onChange={(e) => setFrom(e.target.value)} disabled={busy} />
        </label>
        <label className="sm-field">
          <span>To row</span>
          <input value={to} maxLength={3} onChange={(e) => setTo(e.target.value)} disabled={busy} />
        </label>
        <label className="sm-field">
          <span>Category</span>
          <select value={type} onChange={(e) => setType(e.target.value)} disabled={busy}>
            {SEAT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="sm-btn sm-btn--gold" disabled={busy}>
          {busy ? "Saving..." : "Apply category"}
        </button>
      </form>
      {error && (
        <p className="sm-server-error sm-pricing-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}