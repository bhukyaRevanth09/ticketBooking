
import { useEffect, useRef, useState } from "react";
import managerApi from "../../api/managerApi";
import "./ShowBookings.css";

const money = (n = 0) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const FILTERS = ["all", "confirmed", "pending", "cancelled"];
const matches = (b, f) => f === "all" || b.status === f || (f === "cancelled" && b.status === "expired");

const ShowBookings = ({ show, onClose }) => {
    const ref = useRef(null);
    const [bookings, setBookings] = useState(null);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        if (!ref.current.open) ref.current.showModal();   // Esc closes it
    }, []);

    useEffect(() => {
        let ignore = false;
        setError("");
        setBookings(null);
        managerApi.getShowBookings(show.show_id)
            .then((res) => !ignore && setBookings(res.data))
            .catch((err) => !ignore && setError(err.response?.data?.error?.message || "Could not load bookings."));
        return () => { ignore = true; };
    }, [show.show_id, reload]);

    const text = search.trim().toLowerCase();
    const visible = (bookings || []).filter((b) =>
        matches(b, filter) &&
        `#${b.booking_id} ${b.customer_name} ${b.customer_email} ${b.seats || ""}`.toLowerCase().includes(text)
    );

    return (
        <dialog ref={ref} className="sb" onClose={onClose}
            onClick={(e) => e.target === ref.current && ref.current.close()}>
            <div className="sb-body">
                <header className="sb-head">
                    <div>
                        <h2>{show.movie_title}</h2>
                        <small>{show.start_time.slice(0, 16)}, {show.screen_name}</small>
                    </div>
                    <button onClick={() => ref.current.close()}>Close</button>
                </header>

                <input type="search" placeholder="Search name, email, seat or booking id"
                    aria-label="Search bookings" value={search} onChange={(e) => setSearch(e.target.value)} />

                <div className="sb-filters">
                    {FILTERS.map((f) => (
                        <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                            {f} ({(bookings || []).filter((b) => matches(b, f)).length})
                        </button>
                    ))}
                </div>

                {error && (
                    <p className="sb-error" role="alert">
                        {error} <button onClick={() => setReload((n) => n + 1)}>Try again</button>
                    </p>
                )}
                {!bookings && !error && <p>Loading bookings…</p>}
                {bookings && visible.length === 0 && <p>No bookings match.</p>}

                <ul>
                    {visible.map((b) => (
                        <li key={b.booking_id}>
                            <div>
                                <b>{b.customer_name}</b>
                                <small>{b.customer_email}</small>
                                <small>#{b.booking_id}, booked {b.booked_at}</small>
                                {b.seats && <span className="sb-seats">Seats: {b.seats}</span>}
                            </div>
                            <div className="sb-right">
                                <b>{money(Number(b.total_amount))}</b>
                                <span className={`sb-status ${b.status}`}>{b.status}</span>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </dialog>
    );
};

export default ShowBookings;