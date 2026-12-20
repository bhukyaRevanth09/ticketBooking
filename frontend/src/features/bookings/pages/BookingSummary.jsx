import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    savePendingBooking,
    readPendingBooking,
    clearPendingBooking,
} from "../hooks/bookingRedirect";
import useRazorpay from "../hooks/useRazorPay";
import bookingApi from "../api/bookingApi";
import "./BookingSummary.css";

const TYPE_LABELS = {
    regular: "Regular",
    premium: "Premium",
    recliner: "Recliner",
};

// 170 -> ₹170, 330.5 -> ₹330.50
const formatPrice = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) {
        return "";
    }

    const amount = Number(value);

    return `₹${amount.toLocaleString("en-IN", {
        minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;
};

const BookingSummary = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { openCheckout } = useRazorpay();

    // Normal case: data comes from the Seats page.
    // After login / register / refresh: it is restored from sessionStorage.
    const [booking] = useState(() =>
        location.state?.selectedSeats?.length
            ? location.state
            : readPendingBooking(),
    );

    // Once restored, the saved copy is no longer needed
    useEffect(() => {
        clearPendingBooking();
    }, []);

    const show = booking?.show;
    const lockToken = booking?.lockToken;
    const lockExpiresAt = booking?.lockExpiresAt;
    const selectedSeats = useMemo(
        () => booking?.selectedSeats || [],
        [booking],
    );

    // Payment state
    const [paying, setPaying] = useState(false);
    const [payError, setPayError] = useState("");

    // true after the user cancelled the payment and the seats were released
    const [released, setReleased] = useState(false);

    // true as soon as Razorpay reports a successful payment, so closing the
    // window afterwards never releases paid seats
    const paidRef = useRef(false);

    // The booking holds the seats for the time the seat lock has left (5 minutes
    // in total). The server returns the exact seconds left.
    const [holdEndsAt, setHoldEndsAt] = useState(null);
    const holdUntil = holdEndsAt ?? lockExpiresAt;

    // Recalculate here for display only. The server calculates the real amount.
    const totalPrice = useMemo(
        () =>
            selectedSeats.reduce(
                (sum, seat) => sum + Number(seat.price || 0),
                0,
            ),
        [selectedSeats],
    );

    const hasPrices = selectedSeats.some(
        (seat) => seat.price !== null && seat.price !== undefined,
    );

    // "Regular x 3 at ₹170 = ₹510"
    const breakdown = useMemo(() => {
        const groups = new Map();

        selectedSeats.forEach((seat) => {
            const key = `${seat.seat_type}-${seat.price ?? "none"}`;

            if (!groups.has(key)) {
                groups.set(key, {
                    key,
                    type: seat.seat_type,
                    price: seat.price,
                    labels: [],
                });
            }

            groups.get(key).labels.push(seat.seat_label);
        });

        return [...groups.values()];
    }, [selectedSeats]);

    const showDateTime = show?.start_time
        ? new Date(show.start_time).toLocaleString("en-IN", {
              weekday: "short",
              day: "numeric",
              month: "short",
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
          })
        : "";

    // Countdown for the seat hold
    const [secondsLeft, setSecondsLeft] = useState(() =>
        holdUntil
            ? Math.max(0, Math.floor((holdUntil - Date.now()) / 1000))
            : null,
    );

    useEffect(() => {
        if (!holdUntil || released) return undefined;

        const tick = () =>
            setSecondsLeft(
                Math.max(0, Math.floor((holdUntil - Date.now()) / 1000)),
            );

        tick();
        const timer = setInterval(tick, 1000);

        return () => clearInterval(timer);
    }, [holdUntil, released]);

    const holdExpired = secondsLeft === 0;

    // seats are gone: either the time ran out or the user cancelled the payment
    const seatsGone = holdExpired || released;

    const timerText =
        secondsLeft === null
            ? ""
            : `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
                  secondsLeft % 60,
              ).padStart(2, "0")}`;

    const isLoggedIn = Boolean(localStorage.getItem("accessToken"));

    // The user closed the payment window. Ask the server to release the seats
    // (bookings, booking_seats and Redis). Returns true when the seats are free.
    const releaseSeats = async (bookingId) => {
        try {
            await bookingApi.cancelBooking(bookingId);
            return true;
        } catch (error) {
            const code = error?.response?.data?.error?.code;

            // The payment actually went through: show the booking, do not release
            if (
                code === "BOOKING_PAYMENT_RECEIVED" ||
                code === "BOOKING_ALREADY_CONFIRMED"
            ) {
                navigate(`/booking/success/${bookingId}`, { replace: true });
                return false;
            }

            // Any other problem: the seats are still released automatically
            // when the hold time ends, so the user is not blocked.
            return true;
        }
    };

    const handlePay = async () => {
        // Not logged in: remember the booking, send to login with the
        // current page as "from", and come back here after login.
        if (!localStorage.getItem("accessToken")) {
            const pending = {
                show,
                selectedSeats,
                totalPrice,
                lockToken,
                lockExpiresAt,
            };

            savePendingBooking(pending);

            navigate("/login", {
                state: {
                    from: {
                        pathname: location.pathname,
                        search: location.search,
                        state: pending,
                    },
                },
            });

            return;
        }

        if (paying) return;

        setPayError("");
        setPaying(true);
        paidRef.current = false;

        try {
            // 1. Server creates a pending booking: checks the seat lock and
            //    calculates the price from the database.
            const bookingResponse = await bookingApi.createBooking({
                showId: show?.show_id,
                seatIds: selectedSeats.map((seat) => seat.id),
                lockToken,
            });

            const { bookingId, holdSeconds } = bookingResponse.data;

            if (holdSeconds) {
                setHoldEndsAt(Date.now() + holdSeconds * 1000);
            }

            // 2. Server creates the Razorpay order for that booking
            const orderResponse = await bookingApi.createOrder(bookingId);
            const order = orderResponse.data;

            // 3. Open the Razorpay window
            const loggedUser = JSON.parse(
                localStorage.getItem("user") || "null",
            );

            await openCheckout({
                options: {
                    key: order.keyId,
                    amount: order.amount,
                    currency: order.currency,
                    order_id: order.orderId,
                    name: "Bookora",
                    description: `${selectedSeats.length} ${
                        selectedSeats.length === 1 ? "seat" : "seats"
                    }`,
                    prefill: {
                        name: loggedUser?.name || "",
                        email: loggedUser?.email || "",
                    },
                    theme: { color: "#1f2430" },

                    // Payment done in the checkout window
                    handler: async (response) => {
                        paidRef.current = true;

                        try {
                            await bookingApi.verifyPayment(response);
                        } catch {
                            // The webhook can still confirm the booking.
                            // The success page keeps checking its status.
                        }

                        navigate(`/booking/success/${bookingId}`, {
                            replace: true,
                        });
                    },

                    // User closed the window without paying: release the seats
                    modal: {
                        ondismiss: async () => {
                            if (paidRef.current) return;

                            const freed = await releaseSeats(bookingId);

                            if (!freed) return;   // payment went through, user was moved on

                            setPaying(false);
                            setPayError("");
                            setReleased(true);
                        },
                    },
                },

                // Payment failed inside the window (card declined, etc.).
                // The window stays open so the user can retry; the seats are only
                // released if the user then closes the window.
                onFailed: (failure) => {
                    setPayError(
                        failure?.error?.description ||
                            "Payment failed. Please try again.",
                    );
                },
            });
        } catch (error) {
            setPaying(false);
            setPayError(
                error?.response?.data?.error?.message ||
                    error?.message ||
                    "Could not start the payment. Please try again.",
            );
        }
    };

    // Opened directly (no seats chosen)
    if (!booking || !selectedSeats.length) {
        return (
            <div className="summary-page summary-empty">
                <h2>No seats selected</h2>
                <p>Pick a show and choose your seats to see the summary.</p>

                <button
                    type="button"
                    className="summary-pay"
                    onClick={() => navigate("/movies")}
                >
                    Browse movies
                </button>
            </div>
        );
    }

    return (
        <div className="summary-page">
            <div className="summary-inner">
                <h1>Review your booking</h1>

                <section className="summary-card">
                    <div className="summary-card-head">
                        <h2>Show details</h2>

                        <button
                            type="button"
                            className="summary-link"
                            disabled={paying}
                            onClick={() =>
                                navigate(`/shows/${show?.show_id}/seats`)
                            }
                        >
                            Change seats
                        </button>
                    </div>

                    <div className="summary-tags">
                        {show?.screen_name && <span>{show.screen_name}</span>}
                        {show?.screen_type && <span>{show.screen_type}</span>}
                        {show?.projection_format && (
                            <span>{show.projection_format.toUpperCase()}</span>
                        )}
                        {show?.projection_technology && (
                            <span>{show.projection_technology}</span>
                        )}
                    </div>

                    <p className="summary-time">{showDateTime}</p>
                </section>

                <section className="summary-card">
                    <h2>
                        {selectedSeats.length}{" "}
                        {selectedSeats.length === 1 ? "seat" : "seats"}
                    </h2>

                    <ul className="summary-lines">
                        {breakdown.map((group) => (
                            <li key={group.key}>
                                <div>
                                    <strong>
                                        {TYPE_LABELS[group.type] || group.type}
                                    </strong>
                                    <span>{group.labels.join(", ")}</span>
                                </div>

                                {formatPrice(group.price) && (
                                    <div className="summary-line-price">
                                        {group.labels.length} ×{" "}
                                        {formatPrice(group.price)}
                                        <b>
                                            {formatPrice(
                                                group.labels.length *
                                                    Number(group.price),
                                            )}
                                        </b>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>

                    {hasPrices && (
                        <div className="summary-total">
                            <span>Total</span>
                            <strong>{formatPrice(totalPrice)}</strong>
                        </div>
                    )}
                </section>

                {released ? (
                    <p
                        className="summary-timer summary-timer--expired"
                        role="status"
                    >
                        Payment cancelled. Your seats have been released.
                    </p>
                ) : (
                    secondsLeft !== null && (
                        <p
                            className={`summary-timer ${
                                holdExpired ? "summary-timer--expired" : ""
                            }`}
                            role="status"
                        >
                            {holdExpired
                                ? "Your seats were released. Please choose seats again."
                                : `Seats held for you: ${timerText}`}
                        </p>
                    )
                )}

                {!isLoggedIn && !seatsGone && (
                    <p className="summary-hint">
                        You will be asked to log in before paying. Your seats
                        will be kept while you do.
                    </p>
                )}

                {payError && !released && (
                    <p className="summary-error" role="alert">
                        {payError}
                    </p>
                )}

                {seatsGone ? (
                    <button
                        type="button"
                        className="summary-pay"
                        onClick={() =>
                            navigate(`/shows/${show?.show_id}/seats`)
                        }
                    >
                        Choose seats again
                    </button>
                ) : (
                    <button
                        type="button"
                        className="summary-pay"
                        onClick={handlePay}
                        disabled={paying}
                    >
                        {paying
                            ? "Processing…"
                            : hasPrices
                            ? `Pay ${formatPrice(totalPrice)}`
                            : "Continue"}
                    </button>
                )}
            </div>
        </div>
    );
};

export default BookingSummary;