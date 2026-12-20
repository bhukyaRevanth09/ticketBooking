
import {
  SCREEN_TYPES,
  PROJECTION_FORMATS,
  PROJECTION_TECHNOLOGIES,
  labelFor
} from "./Screenconfig";

export default function ScreenCard({
  screen: s,
  busy,
  onSeats,
  onEdit,
  onToggleStatus,

}) {
  const isActive = s.status === "active";

  return (
    <article className={`ms-card ${isActive ? "" : "is-off"}`}>
      <div className="ms-card-top">
        <h2>{s.name}</h2>

        <span className={`ms-badge ${isActive ? "is-active" : "is-inactive"}`}>
          <i className="ms-dot" />
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <dl className="ms-specs">
        <div>
          <dt>Screen type</dt>
          <dd>{labelFor(SCREEN_TYPES, s.screen_type)}</dd>
        </div>

        <div>
          <dt>Projection format</dt>
          <dd>{labelFor(PROJECTION_FORMATS, s.projection_format)}</dd>
        </div>

        <div>
          <dt>Projection technology</dt>
          <dd>
            {labelFor(
              PROJECTION_TECHNOLOGIES,
              s.projection_technology
            )}
          </dd>
        </div>

        <div>
          <dt>Sound</dt>
          <dd>{s.sound_system || "Not set"}</dd>
        </div>

        <div>
          <dt>Total seats</dt>
          <dd>{s.total_seats ?? "Not set"}</dd>
        </div>
      </dl>

      <div className="ms-card-actions">
        <button className="ms-btn ms-btn-primary" onClick={onSeats}>
          Manage seats
        </button>

        <button className="ms-btn" onClick={onEdit}>
          Edit
        </button>

        <button
          className="ms-btn"
          onClick={onToggleStatus}
          disabled={busy}
        >
          {busy
            ? "Updating..."
            : isActive
              ? "Deactivate"
              : "Activate"}
        </button>

      
      </div>
    </article>
  );
}
