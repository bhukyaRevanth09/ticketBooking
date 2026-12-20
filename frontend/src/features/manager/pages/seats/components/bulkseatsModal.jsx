import { useEffect, useMemo, useState } from "react";
import {
  SEAT_TYPES,
  LIMITS,
  rowName,
  rowIndex,
  isValidRow,
  parseNumberList,
  parseTypeTiers,
  tierType,
} from "../Seatconfig";

let uid = 0;
// gaps: text like "5, 10" = walkway after seat 5 and after seat 10
const newRow = (row, start, end, type, gaps = "") => ({
  id: ++uid,
  row,
  startNumber: String(start),
  endNumber: String(end),
  seatType: type,
  gapAfter: gaps,
});

const preview = (list) =>
  list.slice(0, 5).join(", ") + (list.length > 5 ? ` and ${list.length - 5} more` : "");

// Checks every rule locally so the manager sees problems before the server does
function analyze(rows, existingKeys, remaining) {
  const issues = [];
  const rowErrors = {};
  const seen = new Set();
  const repeated = [];
  const existing = [];
  let total = 0;

  if (rows.length > LIMITS.rows) issues.push(`Maximum ${LIMITS.rows} rows per request.`);

  rows.forEach((r) => {
    const row = r.row.trim().toUpperCase();
    const start = Number(r.startNumber);
    const end = Number(r.endNumber);
    let err = "";
    if (!isValidRow(row)) err = "Row must be 1 to 3 letters.";
    else if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1) err = "Use whole numbers from 1.";
    else if (end < start) err = "'To' must be at least 'From'.";
    else if (end - start + 1 > LIMITS.perRow) err = `Maximum ${LIMITS.perRow} seats per row.`;
    else {
      const gaps = parseNumberList(r.gapAfter);
      if (gaps.some((g) => !Number.isInteger(g) || g < start || g >= end)) {
        err = `Walkway must be after a seat from ${start} to ${end - 1}.`;
      }
    }

    if (err) {
      rowErrors[r.id] = err;
      return;
    }
    for (let n = start; n <= end; n++) {
      const key = `${row}-${n}`;
      total++;
      if (seen.has(key)) repeated.push(`${row}${n}`);
      else seen.add(key);
      if (existingKeys.has(key)) existing.push(`${row}${n}`);
    }
  });

  if (Object.keys(rowErrors).length) issues.push("Fix the highlighted rows.");
  if (repeated.length) issues.push(`Repeated in this request: ${preview(repeated)}.`);
  if (existing.length) issues.push(`Already exist in this screen: ${preview(existing)}.`);
  if (total > LIMITS.perRequest)
    issues.push(`Maximum ${LIMITS.perRequest} seats per request. Create the rest in a second batch.`);
  if (Number.isFinite(remaining) && total > remaining) {
    issues.push(`This adds ${total} seats but only ${remaining} more fit in this screen's capacity.`);
  }
  return { total, issues, rowErrors };
}

export default function BulkSeatsModal({ existingKeys, remaining, onClose, onSubmit }) {
  const [quick, setQuick] = useState({
    firstRow: "A",
    rowCount: "10",
    perRow: "10",
    seatType: "regular",
    tiers: "",
    gapsAfter: "",
    crossAfter: "",
  });
  const [quickError, setQuickError] = useState("");
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const { total, issues, rowErrors } = useMemo(
    () => analyze(rows, existingKeys, remaining),
    [rows, existingKeys, remaining]
  );

  const setQ = (e) => setQuick((p) => ({ ...p, [e.target.name]: e.target.value }));

  const generate = () => {
    const first = quick.firstRow.trim().toUpperCase();
    const count = Number(quick.rowCount);
    const per = Number(quick.perRow);
    const gaps = [...new Set(parseNumberList(quick.gapsAfter))].sort((a, b) => a - b);
    const cross = quick.crossAfter.trim().toUpperCase();

    if (!isValidRow(first)) return setQuickError("First row must be 1 to 3 letters, e.g. A.");
    if (!Number.isInteger(count) || count < 1 || count > LIMITS.rows)
      return setQuickError(`Rows must be 1 to ${LIMITS.rows}.`);
    if (!Number.isInteger(per) || per < 1 || per > LIMITS.perRow)
      return setQuickError(`Seats per row must be 1 to ${LIMITS.perRow}.`);
    if (gaps.some((g) => !Number.isInteger(g) || g < 1 || g >= per)) {
      return setQuickError(`Walkways must be after a seat from 1 to ${per - 1}, e.g. 5 or 5, 10.`);
    }

    let tiers = [];
    if (quick.tiers.trim()) {
      const parsed = parseTypeTiers(quick.tiers);
      if (parsed.error) return setQuickError(parsed.error);
      tiers = parsed.tiers;
    }

    const base = rowIndex(first);
    let crossIdx = -1;
    if (cross) {
      if (!isValidRow(cross)) return setQuickError("Cross aisle row must be letters, e.g. E.");
      crossIdx = rowIndex(cross);
      if (crossIdx < base || crossIdx >= base + count - 1) {
        return setQuickError(
          `Cross aisle must come after one of your rows (${first} to ${rowName(base + count - 2)}).`
        );
      }
    }

    const generated = Array.from({ length: count }, (_, i) => {
      let idx = base + i;
      if (crossIdx >= 0 && idx > crossIdx) idx += 1; // skip one row letter = walkway between rows
      const name = rowName(idx);
      return newRow(name, 1, per, tierType(tiers, name) || quick.seatType, gaps.join(", "));
    });
    setQuickError("");
    setRows(generated);
  };

  const addRow = () => {
    const last = rows[rows.length - 1];
    const next = last && isValidRow(last.row) ? rowName(rowIndex(last.row) + 1) : "A";
    setRows((p) => [
      ...p,
      newRow(next, 1, last ? Number(last.endNumber) || 10 : 10, last?.seatType || "regular", last?.gapAfter || ""),
    ]);
  };

  const updateRow = (id, field, value) =>
    setRows((p) => p.map((r) => (r.id === id ? { ...r, [field]: value } : r)));

  const removeRow = (id) => setRows((p) => p.filter((r) => r.id !== id));

  const handleSubmit = async () => {
    setSaving(true);
    setServerError("");
    try {
      await onSubmit({
        rows: rows.map((r) => ({
          row: r.row.trim().toUpperCase(),
          startNumber: Number(r.startNumber),
          endNumber: Number(r.endNumber),
          seatType: r.seatType,
          gapAfter: [...new Set(parseNumberList(r.gapAfter))].sort((a, b) => a - b),
        })),
      });
    } catch (err) {
      setServerError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          "Could not create the seats."
      );
      setSaving(false);
    }
  };

  const canSubmit = rows.length > 0 && issues.length === 0 && !saving;

  return (
    <div className="sm-overlay" onClick={saving ? undefined : onClose}>
      <div
        className="sm-modal sm-modal--lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sm-bulk-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="sm-bulk-title">Add seats in bulk</h3>
        <p className="sm-modal-sub">
          Generate a layout in one click, then adjust any row. Seat numbers stay continuous (A5, A6, A7).
          A walkway after seat 5 puts a walking gap between A5 and A6.
          {Number.isFinite(remaining) && (
            <>
              {" "}
              This screen has room for <b>{remaining}</b> more seats.
            </>
          )}
        </p>

        {/* Quick layout */}
        <div className="sm-quick">
          <p className="sm-quick-title">Quick layout</p>
          <div className="sm-quick-grid">
            <label className="sm-field">
              <span>First row</span>
              <input name="firstRow" value={quick.firstRow} onChange={setQ} maxLength={3} disabled={saving} />
            </label>
            <label className="sm-field">
              <span>Rows</span>
              <input name="rowCount" type="number" min="1" value={quick.rowCount} onChange={setQ} disabled={saving} />
            </label>
            <label className="sm-field">
              <span>Seats per row</span>
              <input name="perRow" type="number" min="1" value={quick.perRow} onChange={setQ} disabled={saving} />
            </label>
            <label className="sm-field">
              <span>Default category</span>
              <select name="seatType" value={quick.seatType} onChange={setQ} disabled={saving}>
                {SEAT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <button className="sm-btn sm-btn--gold" onClick={generate} disabled={saving}>
              {rows.length ? "Regenerate" : "Generate"}
            </button>
          </div>
          <div className="sm-quick-grid sm-quick-grid--2">
            <label className="sm-field">
              <span>Categories by row (optional)</span>
              <input
                name="tiers"
                placeholder="A-E=regular, F-J=premium"
                value={quick.tiers}
                onChange={setQ}
                disabled={saving}
              />
            </label>
            <label className="sm-field">
              <span>Walkway after seat no. (optional)</span>
              <input
                name="gapsAfter"
                placeholder="e.g. 5 or 5, 10"
                value={quick.gapsAfter}
                onChange={setQ}
                disabled={saving}
              />
            </label>
          </div>
          <div className="sm-quick-grid sm-quick-grid--2">
            <label className="sm-field">
              <span>Cross aisle after row (optional)</span>
              <input
                name="crossAfter"
                placeholder="e.g. E"
                maxLength={3}
                value={quick.crossAfter}
                onChange={setQ}
                disabled={saving}
              />
            </label>
          </div>
          {quickError && <small className="sm-field-error">{quickError}</small>}
        </div>

        {/* Row list */}
        <div className="sm-rows">
          {rows.length > 0 && (
            <div className="sm-bulkrow sm-bulkrow--head" aria-hidden="true">
              <span>Row</span>
              <span>From</span>
              <span>To</span>
              <span>Category</span>
              <span>Walkway after</span>
              <span />
            </div>
          )}
          {rows.map((r) => (
            <div key={r.id}>
              <div className="sm-bulkrow">
                <input
                  aria-label="Row"
                  value={r.row}
                  maxLength={3}
                  onChange={(e) => updateRow(r.id, "row", e.target.value)}
                  aria-invalid={Boolean(rowErrors[r.id])}
                  disabled={saving}
                />
                <input
                  aria-label="From number"
                  type="number"
                  min="1"
                  value={r.startNumber}
                  onChange={(e) => updateRow(r.id, "startNumber", e.target.value)}
                  aria-invalid={Boolean(rowErrors[r.id])}
                  disabled={saving}
                />
                <input
                  aria-label="To number"
                  type="number"
                  min="1"
                  value={r.endNumber}
                  onChange={(e) => updateRow(r.id, "endNumber", e.target.value)}
                  aria-invalid={Boolean(rowErrors[r.id])}
                  disabled={saving}
                />
                <select
                  aria-label="Seat category"
                  value={r.seatType}
                  onChange={(e) => updateRow(r.id, "seatType", e.target.value)}
                  disabled={saving}
                >
                  {SEAT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Walkway after seat numbers"
                  placeholder="none"
                  value={r.gapAfter}
                  onChange={(e) => updateRow(r.id, "gapAfter", e.target.value)}
                  aria-invalid={Boolean(rowErrors[r.id])}
                  disabled={saving}
                />
                <button
                  className="sm-iconbtn"
                  onClick={() => removeRow(r.id)}
                  aria-label={`Remove row ${r.row}`}
                  disabled={saving}
                >
                  &times;
                </button>
              </div>
              {rowErrors[r.id] && <small className="sm-field-error">{rowErrors[r.id]}</small>}
            </div>
          ))}
          <button className="sm-btn sm-btn--ghost" onClick={addRow} disabled={saving}>
            + Add a row manually
          </button>
        </div>

        {/* Summary */}
        <div className="sm-summary">
          <strong>{total}</strong> seats in <strong>{rows.length}</strong> {rows.length === 1 ? "row" : "rows"}
        </div>
        {issues.length > 0 && (
          <ul className="sm-issues" role="alert">
            {issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        )}
        {serverError && (
          <p className="sm-server-error" role="alert">
            {serverError}
          </p>
        )}

        <div className="sm-modal-actions">
          <button className="sm-btn" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="sm-btn sm-btn--primary" onClick={handleSubmit} disabled={!canSubmit}>
            {saving ? "Creating..." : total ? `Create ${total} seats` : "Create seats"}
          </button>
        </div>
      </div>
    </div>
  );
}