import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import managerApi from "../../api/managerApi";

import useDirections from "../../../../hooks/userDirections";
import EditTheatreModal from "../../components/EditTheatreModel";
import { IoIosSend } from "react-icons/io";
import "./MyTheatre.css";

// Shows one detail row only if the value exists
const Detail = ({ label, value }) =>
  value ? (
    <div className="mt-detail">
      <span className="mt-detail-label">{label}</span>
      <span className="mt-detail-value">{value}</span>
    </div>
  ) : null;

// Change these paths to match your manager routes
const ROUTES = {
  screens: "/manager/screens",
  createShow: "/manager/shows"
};

const ACTIONS = [
  { key: "screens", title: "Screens", text: "Add and manage the screens in this theatre.", to: ROUTES.screens },
  { key: "createShow", title: "Create show", text: "Schedule a new show for a movie or event.", to: ROUTES.createShow },
];

export default function MyTheatre() {
  const navigate = useNavigate();
  const [theatre, setTheatre] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const { getDirections, canNavigate, error: directionsError } = useDirections(theatre);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await managerApi.getMyTheatre();
      // managerApi returns response.data, so the theatre is usually res.data
      setTheatre(res?.data ?? res ?? null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your theatre.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleConfirm = async () => {
    const next = theatre.status === "active" ? "inactive" : "active";
    setSaving(true);
    try {
      await managerApi.updateTheatreStatus(theatre.id, next);
      setTheatre((prev) => ({ ...prev, status: next })); // only after success
      setToast(`${theatre.name} is now ${next}.`);
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      setError(err.response?.data?.message || "Could not update the theatre status.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="mt-state">Loading your theatre...</div>;

  if (!theatre) {
    return (
      <div className="mt-state">
        {error ? (
          <div className="mt-error" role="alert">
            <span>{error}</span>
            <button onClick={load}>Retry</button>
          </div>
        ) : (
          "No theatre is assigned to you yet."
        )}
      </div>
    );
  }

  const isActive = theatre.status === "active";
  const cityState = [theatre.city, theatre.state].filter(Boolean).join(", ");
  const hasCoords = theatre.latitude && theatre.longitude;

  return (
    <section className="mt-page">
      {error && (
        <div className="mt-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {/* Hero */}
      <header className="mt-hero">
        <div>
          <p className="mt-eyebrow">My theatre</p>
          <h1>{theatre.name}</h1>
          <p className="mt-hero-location">{cityState}</p>
        </div>
        <span className={`mt-badge ${isActive ? "is-active" : "is-inactive"}`}>
          <i className="mt-dot" />
          {isActive ? "Active" : "Inactive"}
        </span>
      </header>
{/* 
      {/* Quick actions */}
      <div className="mt-actions">
        {ACTIONS.map((a) => (
          <button
            key={a.key}
            className="mt-action"
            onClick={() => navigate(a.to)}
            disabled={!isActive}
            title={!isActive ? "Activate the theatre first" : undefined}
          >
            <span className="mt-action-title">{a.title}</span>
            <span className="mt-action-text">{a.text}</span>
            <span className="mt-action-go">Open &rarr;</span>
          </button>
        ))}
      </div>
     {!isActive && (
  <p className="mt-note">
    Activate the theatre to manage screens and shows.
  </p>
)} 

      <div className="mt-layout">
        {/* Information */}
        <article className="mt-panel">
          <h2>Theatre information</h2>
          <div className="mt-details">
            <Detail label="Theatre name" value={theatre.name} />
            <Detail label="Phone" value={theatre.phone} />
            <Detail label="Address" value={theatre.address} />
            <Detail label="City" value={theatre.city} />
            <Detail label="State" value={theatre.state} />
            <Detail label="Pincode" value={theatre.pincode} />
            <Detail
              label="Coordinates"
              value={hasCoords && `${Number(theatre.latitude).toFixed(4)}, ${Number(theatre.longitude).toFixed(4)}`}
            />
          </div>

          <div className="mt-panel-actions">
            <button className="mt-btn mt-edit-btn" onClick={() => setEditOpen(true)}>
              Edit details
            </button>
            {canNavigate && (
              <button
                className="mt-btn mt-directions"
                onClick={() => getDirections("driving")}
                aria-label="Get directions"
                title="Get directions"
              >
                <IoIosSend />
              </button>
            )}
          </div>
          {directionsError && <p className="mt-note">{directionsError}</p>}
        </article>

        {/* Status control */}
        <aside className="mt-panel">
          <h2>Theatre status</h2>
          <p className="mt-hint">
            {isActive
              ? "Customers can see this theatre and book shows."
              : "This theatre is hidden and cannot take new bookings."}
          </p>
          <button
            className={`mt-btn ${isActive ? "mt-btn-danger" : "mt-btn-primary"}`}
            disabled={saving}
            onClick={() => setConfirmOpen(true)}
          >
            {saving ? "Updating..." : isActive ? "Deactivate theatre" : "Activate theatre"}
          </button>
        </aside>
      </div>

      {/* Status confirmation */}
      {confirmOpen && (
        <div className="mt-overlay" onClick={() => setConfirmOpen(false)}>
          <div className="mt-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{isActive ? "Deactivate" : "Activate"} {theatre.name}?</h3>
            <p>
              {isActive
                ? "New bookings will stop and the theatre will be hidden from customers. Existing bookings are not cancelled."
                : "The theatre will be visible to customers and can take bookings again."}
            </p>
            <div className="mt-modal-actions">
              <button className="mt-btn" onClick={() => setConfirmOpen(false)}>Cancel</button>
              <button
                className={`mt-btn ${isActive ? "mt-btn-danger" : "mt-btn-primary"}`}
                onClick={handleConfirm}
                disabled={saving}
              >
                {isActive ? "Deactivate" : "Activate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit details */}
      {editOpen && (
        <EditTheatreModal
          theatre={theatre}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            setTheatre((prev) => ({ ...prev, ...updated }));
            setEditOpen(false);
            setToast("Theatre details updated.");
          }}
        />
      )}

      {toast && <div className="mt-toast" role="status">{toast}</div>}
    </section>
  );
}