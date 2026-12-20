import { Fragment, useMemo } from "react";
import { SEAT_TYPES, labelFor, buildColumns, rowTag, skippedRows } from "../Seatconfig";

const SLOT = 44; // seat width 38 + 6 gap
const ROW = 46;  // seat height 36 + 10 gap

export default function SeatMap({ rows, onSelect, onAdd, canAdd }) {
  const columns = useMemo(() => buildColumns(rows), [rows]);

  return (
    <div className="sm-mapcard">
      <div className="sm-legend" aria-label="Seat legend">
        {SEAT_TYPES.map((t) => (
          <span key={t.value} className="sm-legend-item">
            <i className={`sm-swatch sm-seat--${t.value}`} /> {t.label}
          </span>
        ))}
        <span className="sm-legend-item"><i className="sm-swatch sm-seat--off" /> Inactive</span>
        <span className="sm-legend-item"><i className="sm-swatch sm-swatch--walk" /> Walkway</span>
      </div>

      <div className="sm-map">
        <div className="sm-screen" aria-hidden="true"><span>SCREEN</span></div>

        {rows.map(({ row, seats }, i) => {
          const byNumber = new Map(seats.map((s) => [s.number, s]));
          const tag = rowTag(seats);
          const gapRows = skippedRows(rows[i - 1]?.row, row); // cross aisle above this row

          return (
            <Fragment key={row}>
              {gapRows > 0 && (
                <div
                  className="sm-rowgap"
                  style={{ height: Math.min(gapRows, 2) * ROW - 10 }}
                  aria-hidden="true"
                />
              )}
              <div className="sm-row">
                <span className="sm-rowlabel">{row}</span>
                <div className="sm-seats">
                  {columns.map((c) => {
                    if (c.aisle) {
                      return (
                        <span
                          key={c.key}
                          className="sm-aisle"
                          style={{ width: Math.min(c.count, 3) * SLOT - 6 }}
                          aria-hidden="true"
                        />
                      );
                    }
                    const s = byNumber.get(c.number);
                    if (s) {
                      return (
                        <button
                          key={c.key}
                          className={`sm-seat sm-seat--${s.type} ${s.status === "active" ? "" : "sm-seat--off"}`}
                          onClick={() => onSelect(s.id)}
                          aria-label={`Seat ${s.label}, ${labelFor(s.type)}, ${s.status}`}
                          title={`${s.label} · ${labelFor(s.type)}${s.status === "active" ? "" : " · inactive"}`}
                        >
                          {s.number}
                        </button>
                      );
                    }
                    return canAdd ? (
                      <button key={c.key} className="sm-slot" onClick={() => onAdd(row, c.number)} aria-label={`Add seat ${row}${c.number}`} title={`Add seat ${row}${c.number}`}>+</button>
                    ) : (
                      <span key={c.key} className="sm-slot sm-slot--blank" aria-hidden="true" />
                    );
                  })}
                </div>
                <span className="sm-rowlabel">{row}</span>
                <span className="sm-rowtag">{tag}</span>
              </div>
            </Fragment>
          );
        })}
      </div>

      <p className="sm-maphint">
        Walkways come from skipped seat numbers (sideways) and skipped row letters (between rows).
        Click a faint <b>+</b> to fill a gap with a seat.
      </p>
    </div>
  );
}