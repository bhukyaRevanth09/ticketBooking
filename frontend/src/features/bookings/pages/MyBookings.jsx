// src/features/booking/pages/MyBookings.jsx

import { useEffect, useState } from "react";
import { PiNavigationArrowLight } from "react-icons/pi";
import { BiMoviePlay } from "react-icons/bi";
import { Link } from "react-router-dom";

import bookingApi from "../api/bookingApi";
import { buildDirectionsUrl,buildAddress } from "../../../utils/theatreLocation";
import "./MyBookings.css";

const PAGE_SIZE = 6;

const TABS = [
    { key: "upcoming", label: "Upcoming" },
    { key: "past", label: "Past" },
    { key: "cancelled", label: "Cancelled" },
];

const EMPTY = {
    upcoming: {
        icon: "🎟",
        title: "No upcoming shows",
        text: "Your next movie night will appear here once you book.",
    },
    past: {
        icon: <BiMoviePlay />,
        title: "No past bookings yet",
        text: "Shows you have watched will be listed here.",
    },
    cancelled: {
        icon: "↩",
        title: "No cancelled bookings",
        text: "Bookings that were cancelled after payment show up here.",
    },
};

const STATUS_LABEL = {
    confirmed: "Confirmed",
    cancelled: "Cancelled",
};

// const directionsUrl = buildDirectionsUrl(booking.theatre);
/* -------------------------------- helpers -------------------------------- */

const formatPrice = (value) =>
    `₹${Number(value).toLocaleString("en-IN", {
        minimumFractionDigits: Number.isInteger(Number(value)) ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;

// "2026-12-20 18:30:00" -> Date (built from parts, so the time is never shifted)
const parseDateTime = (value) => {
    if (!value) return null;

    const [datePart, timePart = "00:00:00"] = String(value).split(" ");
    const [y, m, d] = datePart.split("-").map(Number);
    const [hh, mm] = timePart.split(":").map(Number);

    return new Date(y, m - 1, d, hh, mm);
};

const dateParts = (value) => {
    const date = parseDateTime(value);

    if (!date) return { day: "", month: "", weekday: "", time: "" };

    return {
        day: date.getDate(),
        month: date
            .toLocaleDateString("en-IN", { month: "short" })
            .toUpperCase(),
        weekday: date.toLocaleDateString("en-IN", { weekday: "long" }),
        time: date.toLocaleTimeString("en-IN", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
        }),
    };
};

// "Starts in 2h 15m" / "Tomorrow" / "In 5 days"
const startsIn = (value) => {
    const date = parseDateTime(value);

    if (!date) return "";

    const ms = date - new Date();

    if (ms <= 0) return "";

    const today = new Date();
    const a = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const b = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const dayDiff = Math.round((a - b) / 86400000);

    if (dayDiff === 0) {
        const mins = Math.floor(ms / 60000);

        if (mins < 60) return `Starts in ${mins}m`;

        return `Starts in ${Math.floor(mins / 60)}h ${mins % 60}m`;
    }

    if (dayDiff === 1) return "Tomorrow";

    return `In ${dayDiff} days`;
};

const bookingRef = (id) => `BK-${String(id).padStart(6, "0")}`;


/* ------------------------------ skeleton card ----------------------------- */

const SkeletonTicket = () => (
    <li className="mybk-ticket mybk-skeleton" aria-hidden="true">
        <div className="mybk-skel-poster" />

        <div className="mybk-skel-body">
            <span className="mybk-skel-line mybk-skel-line--short" />
            <span className="mybk-skel-line mybk-skel-line--title" />
            <span className="mybk-skel-line" />
            <span className="mybk-skel-line mybk-skel-line--medium" />
        </div>

        <div className="mybk-skel-stub">
            <span className="mybk-skel-line" />
            <span className="mybk-skel-line mybk-skel-line--short" />
        </div>
    </li>
);


/* -------------------------------- component ------------------------------- */

const MyBookings = () => {
    const [tab, setTab] = useState("upcoming");
    const [page, setPage] = useState(1);
    const [reloadKey, setReloadKey] = useState(0);

    const [bookings, setBookings] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        total: 0,
        totalPages: 1,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await bookingApi.getMyBookings({
                    tab,
                    page,
                    limit: PAGE_SIZE,
                });


                if (cancelled) return;

                setBookings(response.data || []);
                setPagination(
                    response.pagination || { page: 1, total: 0, totalPages: 1 },
                );
            } catch (err) {
                if (cancelled) return;

                setError(
                    err?.response?.data?.error?.message ||
                        "Could not load your bookings.",
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [tab, page, reloadKey]);

    const changeTab = (key) => {
        if (key === tab) return;

        setTab(key);
        setPage(1);
    };

    const activeIndex = TABS.findIndex((item) => item.key === tab);

    return (
        <div className="mybk-page">

            {/* ---------- hero ---------- */}

            <header className="mybk-hero">
                <div className="mybk-hero-inner">
                    <p className="mybk-eyebrow">Bookora</p>

                    <h1>My bookings</h1>

                    <p className="mybk-hero-sub">
                        {loading || error
                            ? "Your tickets, all in one place."
                            : pagination.total === 0
                            ? "Your tickets, all in one place."
                            : `${pagination.total} ${
                                  pagination.total === 1 ? "ticket" : "tickets"
                              } in ${TABS[activeIndex].label.toLowerCase()}`}
                    </p>
                </div>
            </header>


            <div className="mybk-inner">

                {/* ---------- tabs ---------- */}

                <div
                    className="mybk-tabs"
                    role="tablist"
                    data-active={activeIndex}
                >
                    <span className="mybk-tab-indicator" aria-hidden="true" />

                    {TABS.map((item) => (
                        <button
                            type="button"
                            role="tab"
                            aria-selected={tab === item.key}
                            key={item.key}
                            className={`mybk-tab ${
                                tab === item.key ? "is-active" : ""
                            }`}
                            onClick={() => changeTab(item.key)}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>


                {/* ---------- content ---------- */}

                {loading ? (
                    <ul className="mybk-list">
                        <SkeletonTicket />
                        <SkeletonTicket />
                        <SkeletonTicket />
                    </ul>
                ) : error ? (
                    <div className="mybk-state mybk-state--error">
                        <div className="mybk-state-icon">!</div>

                        <h2>Something went wrong</h2>
                        <p>{error}</p>

                        <button
                            type="button"
                            className="mybk-button"
                            onClick={() => setReloadKey((n) => n + 1)}
                        >
                            Try again
                        </button>
                    </div>
                ) : bookings.length === 0 ? (
                    <div className="mybk-state">
                        <div className="mybk-state-icon">{EMPTY[tab].icon}</div>

                        <h2>{EMPTY[tab].title}</h2>
                        <p>{EMPTY[tab].text}</p>

                        {tab !== "cancelled" && (
                            <Link to="/movies" className="mybk-button">
                                Browse movies
                            </Link>
                        )}
                    </div>
                ) : (
                    <>
                        <ul className="mybk-list">
                            {bookings.map((booking, index) => {
                                const parts = dateParts(booking.start_time);
                                const chip =
                                    tab === "upcoming"
                                        ? startsIn(booking.start_time)
                                        : "";

                                const seatCount = booking.seats.length;
                                const theatre = {
                                                  name: booking.theatre_name,
                                                   address: booking.theatre_address,
                                                   city: booking.theatre_city,
                                                   state: booking.theatre_state,
                                                   pincode: booking.theatre_pincode,
                                                   latitude: booking.theatre_latitude,
                                                   longitude: booking.theatre_longitude
                                               };

const address = buildAddress(theatre);
const directionsUrl = buildDirectionsUrl(theatre, address);

                                return (
                                    <li
                                        className={`mybk-ticket mybk-ticket--${tab}`}
                                        key={booking.id}
                                        style={{ animationDelay: `${index * 70}ms` }}
                                    >

                                        {/* poster + date */}

                                        <div className="mybk-poster">
                                            {booking.movie_poster ? (
                                                <img
                                                    src={booking.movie_poster}
                                                    alt={booking.movie_title}
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <span
                                                    className="mybk-poster-empty"
                                                    aria-hidden="true"
                                                >
                                                  <BiMoviePlay />
                                                </span>
                                            )}

                                            <div className="mybk-date">
                                                <strong>{parts.day}</strong>
                                                <span>{parts.month}</span>
                                            </div>
                                        </div>


                                        {/* details */}

                                        <div className="mybk-info">
                                            <div className="mybk-topline">
                                                <span className="mybk-ref">
                                                    {bookingRef(booking.id)}
                                                </span>

                                                <span
                                                    className={`mybk-badge mybk-badge--${booking.status}`}
                                                >
                                                    {STATUS_LABEL[booking.status] ||
                                                        booking.status}
                                                </span>

                                                {chip && (
                                                    <span className="mybk-chip">
                                                        {chip}
                                                    </span>
                                                )}
                                            </div>

                                            <h2>{booking.movie_title}</h2>

                                            <p className="mybk-when">
                                                {parts.weekday}
                                                <i aria-hidden="true">·</i>
                                                {parts.time}
                                            </p>

                                          <p className="mybk-where">
                                                <span aria-hidden="true">
                                                    <PiNavigationArrowLight />
                                                </span>

                                                {directionsUrl ? (
                                                    <a
                                                        href={directionsUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        title={`Get directions to ${booking.theatre_name}`}
                                                    >
                                                        {booking.theatre_name}
                                                        {booking.theatre_city
                                                            ? `, ${booking.theatre_city}`
                                                            : ""}
                                                    </a>
                                                ) : (
                                                    booking.theatre_name
                                                )}
                                            </p>

                                            <p className="mybk-screen">
                                                {booking.screen_name}
                                                <i aria-hidden="true">·</i>
                                                {seatCount}{" "}
                                                {seatCount === 1 ? "seat" : "seats"}
                                            </p>
                                        </div>


                                        {/* perforation */}

                                        <div className="mybk-perf" aria-hidden="true" />


                                        {/* stub */}

                                        <div className="mybk-stub">
                                            <div>
                                                <p className="mybk-stub-label">Seats</p>

                                                <div className="mybk-seat-chips">
                                                    {booking.seats.map((seat) => (
                                                        <span
                                                            key={seat.seat_label}
                                                            className={`mybk-seat mybk-seat--${seat.seat_type}`}
                                                        >
                                                            {seat.seat_label}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="mybk-stub-bottom">
                                                <div className="mybk-amount">
                                                    <small>
                                                        {booking.status === "cancelled"
                                                            ? "Amount"
                                                            : "Total paid"}
                                                    </small>
                                                    <strong>
                                                        {formatPrice(
                                                            booking.total_amount,
                                                        )}
                                                    </strong>
                                                </div>

                                                <Link
                                                    to={`/booking/success/${booking.id}`}
                                                    className="mybk-view"
                                                >
                                                    View ticket
                                                    <span aria-hidden="true">→</span>
                                                </Link>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>


                        {pagination.totalPages > 1 && (
                            <nav className="mybk-pagination" aria-label="Pages">
                                <button
                                    type="button"
                                    className="mybk-page-btn"
                                    onClick={() => setPage(pagination.page - 1)}
                                    disabled={pagination.page <= 1}
                                >
                                    ← Previous
                                </button>

                                <span className="mybk-page-info">
                                    Page <b>{pagination.page}</b> of{" "}
                                    {pagination.totalPages}
                                </span>

                                <button
                                    type="button"
                                    className="mybk-page-btn"
                                    onClick={() => setPage(pagination.page + 1)}
                                    disabled={
                                        pagination.page >= pagination.totalPages
                                    }
                                >
                                    Next →
                                </button>
                            </nav>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default MyBookings;