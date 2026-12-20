// src/features/booking/pages/BookingSuccess.jsx

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import bookingApi from "../api/bookingApi";
import "./BookingSuccess.css";

const POLL_MS = 3000;
const MAX_POLLS = 10;

const formatPrice = (value) =>
    `₹${Number(value).toLocaleString("en-IN", {
        minimumFractionDigits: Number.isInteger(Number(value)) ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;

// "2026-12-20 18:30:00" -> "Sun, 20 Dec, 6:30 pm" (built from parts, never shifted)
const formatShowTime = (value) => {
    if (!value) return "";

    const [datePart, timePart = "00:00:00"] = String(value).split(" ");
    const [y, m, d] = datePart.split("-").map(Number);
    const [hh, mm] = timePart.split(":").map(Number);

    return new Date(y, m - 1, d, hh, mm).toLocaleString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
};

const BookingSuccess = () => {
    const { bookingId } = useParams();

    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        let timer = null;
        let attempts = 0;

        // The payment is confirmed by /verify and by the Razorpay webhook.
        // If it has not landed yet, check again a few times.
        const load = async () => {
            try {
                const response = await bookingApi.getBooking(bookingId);

                if (cancelled) return;

                setBooking(response.data);
                setError("");
                setLoading(false);

                if (response.data.status === "pending" && attempts < MAX_POLLS) {
                    attempts += 1;
                    timer = setTimeout(load, POLL_MS);
                }
            } catch (err) {
                if (cancelled) return;

                setError(
                    err?.response?.data?.error?.message ||
                        "Could not load your booking.",
                );
                setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [bookingId]);

    if (loading) {
        return (
            <div className="success-page">
                <p>Loading your booking…</p>
            </div>
        );
    }

    if (error || !booking) {
        return (
            <div className="success-page">
                <h2>Booking not found</h2>
                <p>{error || "We could not find this booking."}</p>

                <Link to="/movies" className="success-button">
                    Browse movies
                </Link>
            </div>
        );
    }

    const confirmed = booking.status === "confirmed";
    const pending = booking.status === "pending";

    return (
        <div className="success-page">
            <div className="success-card">
                <div
                    className={`success-icon ${
                        confirmed
                            ? "success-icon--ok"
                            : pending
                            ? "success-icon--wait"
                            : "success-icon--fail"
                    }`}
                    aria-hidden="true"
                >
                    {confirmed ? "✓" : pending ? "…" : "!"}
                </div>

                <h1>
                    {confirmed
                        ? "Booking confirmed"
                        : pending
                        ? "Confirming your payment"
                        : "Booking not confirmed"}
                </h1>

                <p className="success-sub">
                    {confirmed
                        ? "Your seats are booked. Enjoy the show!"
                        : pending
                        ? "This usually takes a few seconds. Please do not close this page."
                        : "We could not confirm this booking. If money was deducted, it will be refunded automatically."}
                </p>

                <dl className="success-details">
                    <div>
                        <dt>Movie</dt>
                        <dd>{booking.movie_title}</dd>
                    </div>

                    <div>
                        <dt>Theatre</dt>
                        <dd>
                            {booking.theatre_name}
                            {booking.theatre_city ? `, ${booking.theatre_city}` : ""}
                        </dd>
                    </div>

                    <div>
                        <dt>Screen</dt>
                        <dd>{booking.screen_name}</dd>
                    </div>

                    <div>
                        <dt>Show time</dt>
                        <dd>{formatShowTime(booking.start_time)}</dd>
                    </div>

                    <div>
                        <dt>Seats</dt>
                        <dd>
                            {booking.seats.map((seat) => seat.seat_label).join(", ")}
                        </dd>
                    </div>

                    <div>
                        <dt>Amount</dt>
                        <dd>{formatPrice(booking.total_amount)}</dd>
                    </div>

                    <div>
                        <dt>Booking ID</dt>
                        <dd>#{booking.id}</dd>
                    </div>
                </dl>

                <Link to="/bookings" className="success-button">
                    {confirmed ? "ok" : "Back to movies"}
                </Link>
            </div>
        </div>
    );
};

export default BookingSuccess;