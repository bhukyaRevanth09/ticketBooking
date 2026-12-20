import { Fragment, useMemo } from "react";
import { SEAT_TYPES, labelFor, buildColumns, rowTag, skippedRows, getGapNumbers } from "../Seatconfig";

const SLOT = 48; // seat width 38 + 10 gap
const ROW = 50; // seat height 36 + 14 gap

export default function SeatMap({ rows, onSelect, onAdd, canAdd }) {
  const columns = useMemo(() => {
    const gaps = getGapNumbers(rows.flatMap((r) => r.seats));
    return buildColumns(rows, gaps);
  }, [rows]);

  return (
    <div className="sm-mapcard">
      <div className="sm-legend" aria-label="Seat legend">
        {SEAT_TYPES.map((t) => (
          <span key={t.value} className="sm-legend-item">
            <i className={`sm-swatch sm-seat--${t.value}`} /> {t.label}
          </span>
        ))}
        <span className="sm-legend-item">
          <i className="sm-swatch sm-seat--off" /> Inactive
        </span>
        <span className="sm-legend-item">
          <i className="sm-swatch sm-swatch--walk" /> Walkway
        </span>
      </div>

      <div className="sm-map">
        <div className="sm-screen" aria-hidden="true">
          <span>SCREEN</span>
        </div>

        {rows.map(({ row, seats }, i) => {
          const byNumber = new Map(seats.map((s) => [s.number, s]));
          const tag = rowTag(seats);
          const gapRows = skippedRows(rows[i - 1]?.row, row);

          return (
            <Fragment key={row}>
              {gapRows > 0 && (
                <div
                  className="sm-rowgap"
                  style={{ height: Math.min(gapRows, 2) * ROW - 14 }}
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
                          style={{ width: Math.min(c.count, 3) * SLOT - 10 }}
                          aria-hidden="true"
                        />
                      );
                    }
                    const s = byNumber.get(c.number);
                    let cell;
                    if (s) {
                      cell = (
                        <button
                          className={`sm-seat sm-seat--${s.type} ${s.status === "active" ? "" : "sm-seat--off"}`}
                          onClick={() => onSelect(s.id)}
                          aria-label={`Seat ${s.label}, ${labelFor(s.type)}, ${s.status}`}
                          title={`${s.label} · ${labelFor(s.type)}${s.status === "active" ? "" : " · inactive"}`}
                        >
                          {s.number}
                        </button>
                      );
                    } else if (canAdd) {
                      cell = (
                        <button
                          className="sm-slot"
                          onClick={() => onAdd(row, c.number)}
                          aria-label={`Add seat ${row}${c.number}`}
                          title={`Add seat ${row}${c.number}`}
                        >
                          +
                        </button>
                      );
                    } else {
                      cell = <span className="sm-slot sm-slot--blank" aria-hidden="true" />;
                    }
                    return (
                      <Fragment key={c.key}>
                        {cell}
                        {c.walkwayAfter && <span className="sm-walkway" title="Walkway" aria-hidden="true" />}
                      </Fragment>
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
        The dotted gap is a walkway: seats on either side of it are not next to each other. Click a faint{" "}
        <b>+</b> to fill an empty spot with a seat.
      </p>
    </div>
  );
}