
import { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import managerApi from "../../api/managerApi";
import SeatMap from "./components/SeatMap";
import UpdateSeatModal from "./components/UpdateSeatModal";
import DeleteSeatModal from "./components/DeleteSeatModal";
import CreateSeatModal from "./components/CreateSeatModal";
import BulkSeatsModal from "./components/BulkSeatsModal";
import WalkwayPanel from "./components/WalkingWayPanel";
import CategoryPanel from "./components/CategoryPanel";
import {
  SEAT_TYPES,
  normalizeList,
  groupByRow,
  getGapNumbers,
  rowIndex,
  labelFor,
} from "./Seatconfig";
import "./ManagerSeats.css";

export default function ManagerSeats() {
  const { screenId } = useParams();
  const navigate = useNavigate();

  const [theatre, setTheatre] = useState(null);
  const [screen, setScreen] = useState(null);
  const [seats, setSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [slotDefaults, setSlotDefaults] = useState(null);

  const fetchSeats = useCallback(
    async (theatreId) => {
      const res = await managerApi.getSeatsByScreen(theatreId, screenId);
      setSeats(normalizeList(res));
    },
    [screenId]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const t = await managerApi.getMyTheatre();
      const th = t?.data ?? t;

      setTheatre(th);

      const [sc] = await Promise.all([
        managerApi.getScreenById(th.id, screenId),
        fetchSeats(th.id),
      ]);

      setScreen(sc?.data ?? sc);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        "Could not load the seats."
      );
    } finally {
      setLoading(false);
    }
  }, [screenId, fetchSeats]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleCreateSeat = async (payload) => {
    await managerApi.createSeat(theatre.id, screenId, {
      ...payload,
      gapAfter: gapNumbers.includes(payload.seatNumber),
    });

    await fetchSeats(theatre.id);
    setModal(null);
    setToast("Seat created.");
  };

  const handleCreateBulk = async (payload) => {
    const res = await managerApi.createBulkSeats(
      theatre.id,
      screenId,
      payload
    );

    await fetchSeats(theatre.id);
    setModal(null);

    const count = res?.data?.affectedRows;
    setToast(count ? `${count} seats created.` : "Seats created.");
  };

  const handleChangeType = async (seat, type) => {
    await managerApi.updateSeat(theatre.id, screenId, seat.id, {
      seatType: type,
    });

    setSeats((prev) =>
      prev.map((s) =>
        s.id === seat.id ? { ...s, type } : s
      )
    );

    setToast(`Seat ${seat.label} updated.`);
  };

  const handleToggleStatus = async (seat) => {
    const next =
      seat.status === "active" ? "inactive" : "active";

    await managerApi.updateSeatStatus(
      theatre.id,
      screenId,
      seat.id,
      next
    );

    setSeats((prev) =>
      prev.map((s) =>
        s.id === seat.id ? { ...s, status: next } : s
      )
    );

    setToast(`Seat ${seat.label} is now ${next}.`);
  };

  const handleDeleteSeat = async (seat) => {
    await managerApi.deleteSeat(theatre.id, screenId, seat.id);

    setSeats((prev) =>
      prev.filter((s) => s.id !== seat.id)
    );

    setDeletingId(null);
    setToast(`Seat ${seat.label} deleted.`);
  };

  const handleSetWalkway = async (number, on) => {
    await managerApi.setSeatWalkway(
      theatre.id,
      screenId,
      { number, on }
    );

    setSeats((prev) =>
      prev.map((s) =>
        s.number === number
          ? { ...s, gapAfter: on }
          : s
      )
    );

    setToast(
      on
        ? `Walkway added after seat ${number}.`
        : `Walkway removed after seat ${number}.`
    );
  };

  const handleSetCategory = async (
    fromRow,
    toRow,
    seatType
  ) => {
    const a = rowIndex(fromRow);
    const b = rowIndex(toRow);

    const lo = a <= b ? fromRow : toRow;
    const hi = a <= b ? toRow : fromRow;

    await managerApi.updateSeatTypeRange(
      theatre.id,
      screenId,
      {
        fromRow: lo,
        toRow: hi,
        seatType,
      }
    );

    const min = Math.min(a, b);
    const max = Math.max(a, b);

    setSeats((prev) =>
      prev.map((s) => {
        const i = rowIndex(s.row);

        return i >= min && i <= max
          ? { ...s, type: seatType }
          : s;
      })
    );

    setToast(
      `Rows ${lo}–${hi} set to ${labelFor(seatType)}.`
    );
  };

  const rows = useMemo(
    () => groupByRow(seats),
    [seats]
  );

  const gapNumbers = useMemo(
    () => getGapNumbers(seats),
    [seats]
  );

  const seatNumbers = useMemo(
    () => [...new Set(seats.map((s) => s.number))],
    [seats]
  );

  const existingKeys = useMemo(
    () => new Set(seats.map((s) => `${s.row}-${s.number}`)),
    [seats]
  );

  const selectedSeat =
    seats.find((s) => s.id === selectedId) || null;

  const deletingSeat =
    seats.find((s) => s.id === deletingId) || null;

  const stats = useMemo(() => {
    const byType = Object.fromEntries(
      SEAT_TYPES.map((t) => [t.value, 0])
    );

    let inactive = 0;

    seats.forEach((s) => {
      byType[s.type] = (byType[s.type] || 0) + 1;

      if (s.status !== "active") {
        inactive++;
      }
    });

    return { byType, inactive };
  }, [seats]);

  const capacity = Number(screen?.total_seats) || 0;

  const remaining = capacity
    ? Math.max(capacity - seats.length, 0)
    : Infinity;

  const pct = capacity
    ? Math.min(
        100,
        Math.round((seats.length / capacity) * 100)
      )
    : 0;

  const full = capacity > 0 && remaining === 0;

  if (loading) {
    return (
      <section className="sm-page" aria-busy="true">
        <div
          className="sm-hero sm-skeleton"
          style={{ height: 150 }}
        />
        <div
          className="sm-skeleton"
          style={{
            height: 90,
            margin: "20px 0",
            borderRadius: 12,
          }}
        />
        <div
          className="sm-skeleton"
          style={{ height: 320, borderRadius: 12 }}
        />
      </section>
    );
  }

  if (!theatre || !screen) {
    return (
      <div className="sm-state">
        <div className="sm-error" role="alert">
          <span>
            {error || "This screen could not be found."}
          </span>
          <button onClick={load}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <section className="sm-page">
      {error && (
        <div className="sm-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            Dismiss
          </button>
        </div>
      )}

      {/* Hero */}
      <header className="sm-hero">
        <div className="sm-hero-content">
          <button
            className="sm-back"
            onClick={() => navigate("/manager/screens")}
          >
            &larr; Back to screens
          </button>

          <p className="sm-eyebrow">{theatre.name}</p>

          <h1>{screen.name} seats</h1>

         <p className="sm-hero-sub">
  {[
    screen.screen_type?.toUpperCase(),
    screen.projection_format?.toUpperCase(),
    screen.projection_technology === "imax_laser"
      ? "IMAX Laser"
      : screen.projection_technology?.toUpperCase(),
    screen.sound_system,
  ]
    .filter(Boolean)
    .join(" · ")}
</p>
        </div>

        <div className="sm-hero-actions">
          <button
            type="button"
            className="sm-btn sm-btn--gold"
            onClick={() => setModal("bulk")}
            disabled={full}
          >
            + Add rows (bulk)
          </button>

          <button
            type="button"
            className="sm-btn sm-btn--light"
            onClick={() => {
              setSlotDefaults(null);
              setModal("single");
            }}
            disabled={full}
          >
            + Add seat
          </button>
        </div>
      </header>

      {/* Capacity and stats */}
      <div className="sm-overview">
        <div className="sm-capacity">
          <div className="sm-capacity-top">
            <span>
              <strong>{seats.length}</strong>
              {capacity ? ` of ${capacity}` : ""}
              {" "}seats created
            </span>

            {capacity > 0 && (
              <span className="sm-capacity-pct">
                {pct}%
              </span>
            )}
          </div>

          {capacity > 0 && (
            <div
              className="sm-bar"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="sm-bar-fill"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}

          {full && (
            <p className="sm-note">
              This screen has reached its capacity.
              Increase total seats in the screen settings
              to add more.
            </p>
          )}
        </div>

        {SEAT_TYPES.map((t) => (
          <div key={t.value} className="sm-stat">
            <span className="sm-stat-value">
              {stats.byType[t.value] || 0}
            </span>
            <span className="sm-stat-label">
              {t.label}
            </span>
          </div>
        ))}

        <div className="sm-stat">
          <span className="sm-stat-value">
            {stats.inactive}
          </span>
          <span className="sm-stat-label">
            Inactive
          </span>
        </div>
      </div>

      {/* Seat category panel */}
      {seats.length > 0 && (
        <div className="sm-category-box">
          <CategoryPanel
            rows={rows}
            onApply={handleSetCategory}
          />
        </div>
      )}

      {/* Walkway settings */}
      {seats.length > 0 && (
        <WalkwayPanel
          gapNumbers={gapNumbers}
          seatNumbers={seatNumbers}
          onSet={handleSetWalkway}
        />
      )}

      {/* Seat map */}
      {seats.length === 0 ? (
        <div className="sm-empty">
          <h2>No seats yet</h2>
          <p>
            Use the quick layout to create all your rows
            in one go, for example 10 rows of 12 seats.
          </p>

          <button
            className="sm-btn sm-btn--primary"
            onClick={() => setModal("bulk")}
          >
            + Add rows (bulk)
          </button>
        </div>
      ) : (
        <SeatMap
          rows={rows}
          onSelect={setSelectedId}
          canAdd={!full}
          onAdd={(row, number) => {
            const r = rows.find((x) => x.row === row);
            const types = [
              ...new Set(
                (r?.seats ?? []).map((s) => s.type)
              ),
            ];

            setSlotDefaults({
              row,
              number,
              type:
                types.length === 1
                  ? types[0]
                  : "regular",
            });

            setModal("single");
          }}
        />
      )}

      {/* Bulk seat modal */}
      {modal === "bulk" && (
        <BulkSeatsModal
          existingKeys={existingKeys}
          remaining={remaining}
          onClose={() => setModal(null)}
          onSubmit={handleCreateBulk}
        />
      )}

      {/* Single seat modal */}
      {modal === "single" && (
        <CreateSeatModal
          defaults={slotDefaults}
          existingKeys={existingKeys}
          remaining={remaining}
          onClose={() => setModal(null)}
          onSubmit={handleCreateSeat}
        />
      )}

      {/* Update seat modal */}
      {selectedSeat && (
        <UpdateSeatModal
          key={selectedSeat.id}
          seat={selectedSeat}
          onClose={() => setSelectedId(null)}
          onChangeType={handleChangeType}
          onToggleStatus={handleToggleStatus}
          onRequestDelete={(seat) => {
            setSelectedId(null);
            setDeletingId(seat.id);
          }}
        />
      )}

      {/* Delete seat modal */}
      {deletingSeat && (
        <DeleteSeatModal
          seat={deletingSeat}
          onClose={() => setDeletingId(null)}
          onConfirm={handleDeleteSeat}
        />
      )}

      {toast && (
        <div className="sm-toast" role="status">
          {toast}
        </div>
      )}
    </section>
  );
}
