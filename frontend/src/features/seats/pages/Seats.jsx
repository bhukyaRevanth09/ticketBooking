import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import seatApi from "../api/seatApi";
import "./Seats.css";

const MAX_SEATS = 10;

const SEAT_TYPES = [
    { key: "regular", label: "Regular" },
    { key: "premium", label: "Premium" },
    { key: "recliner", label: "Recliner" },
];

// The backend sends is_booked = true for seats already taken in this show
const isSeatTaken = (seat) =>
    seat.is_booked === true ||
    seat.is_booked === 1 ||
    seat.is_locked === true ||
    ["booked", "sold", "blocked", "unavailable"].includes(seat.status);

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

const Seats = () => {
    const { showId } = useParams();
    const navigate = useNavigate();

    const [show, setShow] = useState(null);
    const [seats, setSeats] = useState([]);
    const [selectedSeats, setSelectedSeats] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [locking, setLocking] = useState(false);

    const tokenKey = `seatLockToken:${showId}`;

    // Load the seat map ("silent" refreshes without the full-page loader)
    const loadSeats = useCallback(
        async (silent = false) => {
            try {
                if (!silent) setLoading(true);
                setError("");

                // Our own held seats stay selectable after coming back
                const lockToken =
                    sessionStorage.getItem(`seatLockToken:${showId}`) ||
                    undefined;

                const response = await seatApi.getSeatsForShow(showId, {
                    lockToken,
                });

                setShow(response.show);
                setSeats(response.seats);
            } catch (err) {
                console.error("Failed to fetch seats:", err);

                setError(
                    err.response?.data?.error?.message ||
                        "Failed to load seats",
                );
            } finally {
                setLoading(false);
            }
        },
        [showId],
    );

    useEffect(() => {
        loadSeats();
    }, [loadSeats]);

    // Auto-hide the notice
    useEffect(() => {
        if (!notice) return undefined;
        const timer = setTimeout(() => setNotice(""), 2500);
        return () => clearTimeout(timer);
    }, [notice]);

    // Group seats by row
    const groupedSeats = useMemo(() => {
        return seats.reduce((groups, seat) => {
            const row = seat.seat_row;
            if (!groups[row]) groups[row] = [];
            groups[row].push(seat);
            return groups;
        }, {});
    }, [seats]);

    // Screen is at the bottom, so the back rows go on top and
    // the front row (A) sits closest to the screen.
    const rowEntries = useMemo(
        () => Object.entries(groupedSeats).reverse(),
        [groupedSeats],
    );

    // Group neighbouring rows that share the same seat type and price,
    // so the price is shown once per block (e.g. rows A-I = Rs 170)
    const rowSections = useMemo(() => {
        const sections = [];

        rowEntries.forEach(([row, rowSeats]) => {
            const first = rowSeats[0];
            const key = `${first.seat_type}-${first.price ?? "none"}`;
            const last = sections[sections.length - 1];

            if (last && last.key === key) {
                last.rows.push([row, rowSeats]);
            } else {
                sections.push({
                    key,
                    seatType: first.seat_type,
                    price: first.price,
                    rows: [[row, rowSeats]],
                });
            }
        });

        return sections;
    }, [rowEntries]);

    // Seat types present on this screen (for the legend)
    const availableTypes = useMemo(() => {
        return SEAT_TYPES.filter((type) =>
            seats.some((seat) => seat.seat_type === type.key),
        );
    }, [seats]);

    // Select or deselect a seat
    const toggleSeat = (seat) => {
        if (isSeatTaken(seat)) return;

        const alreadySelected = selectedSeats.includes(seat.id);

        if (!alreadySelected && selectedSeats.length >= MAX_SEATS) {
            setNotice(`You can select up to ${MAX_SEATS} seats at a time.`);
            return;
        }

        setNotice("");
        setSelectedSeats((previous) =>
            alreadySelected
                ? previous.filter((id) => id !== seat.id)
                : [...previous, seat.id],
        );
    };

    const clearSelection = () => {
        setSelectedSeats([]);
        setNotice("");
    };

    // Hold the seats in Redis, then go to the summary.
    // If another user got any seat first, the server answers 409.
    const handleContinue = async () => {
        if (!selectedSeats.length || locking) return;

        setLocking(true);
        setNotice("");

        try {
            const result = await seatApi.lockSeats(showId, {
                seatIds: selectedSeats,
                lockToken: sessionStorage.getItem(tokenKey) || undefined,
            });

            sessionStorage.setItem(tokenKey, result.lockToken);

            navigate("/booking/summary", {
                state: {
                    show,
                    selectedSeats: selectedSeatDetails,
                    totalPrice,
                    lockToken: result.lockToken,
                    // computed on this device, so clock differences don't matter
                    lockExpiresAt: Date.now() + result.expiresIn * 1000,
                },
            });
        } catch (err) {
            if (err.response?.status === 409) {
                setSelectedSeats([]);
                setNotice(
                    "Someone just took one of those seats. Please choose again.",
                );
                await loadSeats(true);
            } else {
                setNotice(
                    err.response?.data?.error?.message ||
                        "Could not hold your seats. Please try again.",
                );
            }
        } finally {
            setLocking(false);
        }
    };

    // Complete selected seat objects
    const selectedSeatDetails = useMemo(() => {
        return seats.filter((seat) => selectedSeats.includes(seat.id));
    }, [seats, selectedSeats]);

    // Total price of the selected seats
    const totalPrice = useMemo(() => {
        return selectedSeatDetails.reduce(
            (sum, seat) => sum + Number(seat.price || 0),
            0,
        );
    }, [selectedSeatDetails]);

    const hasPrices = seats.some(
        (seat) => seat.price !== null && seat.price !== undefined,
    );

    // Format show date and time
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

    if (loading) {
        return (
            <div className="seats-state">
                <div className="seats-spinner" aria-hidden="true"></div>
                <h2>Loading seats…</h2>
                <p>Getting the latest seat map for this show.</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="seats-state seats-error" role="alert">
                <h2>Unable to load seats</h2>
                <p>{error}</p>

                <div className="seats-state-actions">
                    <button type="button" onClick={() => navigate(-1)}>
                        Go back
                    </button>
                </div>
            </div>
        );
    }

    if (!seats.length) {
        return (
            <div className="seats-state">
                <h2>No seats available</h2>
                <p>This screen currently has no active seats.</p>

                <div className="seats-state-actions">
                    <button type="button" onClick={() => navigate(-1)}>
                        Go back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="seat-booking-page">
            <div className="seat-booking-inner">
                {/* Show information */}
                <header className="seat-show-info">
                    <button
                        type="button"
                        className="seat-back"
                        onClick={() => navigate(-1)}
                        aria-label="Go back"
                    >
                        ‹
                    </button>

                    <div className="seat-show-title">
                        <h1>Choose your seats</h1>

                        <div className="seat-show-tags">
                            {show?.screen_name && (
                                <span>{show.screen_name}</span>
                            )}
                            {show?.screen_type && (
                                <span>{show.screen_type}</span>
                            )}
                            {show?.projection_format && (
                                <span>
                                    {show.projection_format.toUpperCase()}
                                </span>
                            )}
                            {show?.projection_technology && (
                                <span>{show.projection_technology}</span>
                            )}
                        </div>
                    </div>

                    <div className="seat-show-time">
                        <strong>{showDateTime}</strong>
                        <span>Show #{show?.show_id}</span>
                    </div>
                </header>

                {/* Seats layout: back rows on top, front row next to the screen */}
                <div className="seat-layout" role="group" aria-label="Seat map">
                    {rowSections.map((section) => (
                        <div className="seat-section" key={section.rows[0][0]}>
                            <div className="seat-section-head">
                                {formatPrice(section.price) && (
                                    <strong>
                                        {formatPrice(section.price)}
                                    </strong>
                                )}
                                <span>
                                    {SEAT_TYPES.find(
                                        (type) => type.key === section.seatType,
                                    )?.label || section.seatType}
                                </span>
                            </div>

                            {section.rows.map(([row, rowSeats]) => (
                                <div className="seat-row" key={row}>
                                    <span className="seat-row-label">
                                        {row}
                                    </span>

                                    <div className="seat-row-items">
                                        {rowSeats.map((seat) => {
                                            const isSelected =
                                                selectedSeats.includes(seat.id);
                                            const taken = isSeatTaken(seat);

                                            const className = [
                                                "cinema-seat",
                                                `cinema-seat--${seat.seat_type}`,
                                                isSelected &&
                                                    "cinema-seat--selected",
                                                taken && "cinema-seat--taken",
                                                seat.gap_after &&
                                                    "cinema-seat--gap",
                                            ]
                                                .filter(Boolean)
                                                .join(" ");

                                            return (
                                                <button
                                                    key={seat.id}
                                                    type="button"
                                                    title={
                                                        taken
                                                            ? `${seat.seat_label} - Not available`
                                                            : `${seat.seat_label} - ${seat.seat_type}`
                                                    }
                                                    aria-label={`Seat ${seat.seat_label}, ${seat.seat_type}${taken ? ", not available" : ""}`}
                                                    className={className}
                                                    onClick={() =>
                                                        toggleSeat(seat)
                                                    }
                                                    aria-pressed={isSelected}
                                                    disabled={taken}
                                                >
                                                    {seat.seat_number}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <span className="seat-row-label">
                                        {row}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>

                {/* Screen */}
                <div className="cinema-screen-container">
                    <div className="cinema-screen"></div>
                    <p>Screen this way</p>
                </div>

                {/* Seat legend with prices */}
                <div className="seat-legend">
                    {availableTypes.map((type) => (
                        <div key={type.key}>
                            <span className={`legend-seat ${type.key}`}></span>
                            <small>{type.label}</small>
                        </div>
                    ))}

                    <div>
                        <span className="legend-seat selected"></span>
                        <small>Selected</small>
                    </div>

                    <div>
                        <span className="legend-seat taken"></span>
                        <small>Not available</small>
                    </div>
                </div>
            </div>

            {/* Sticky selection bar */}
            <div className="seat-booking-bar">
                <div className="seat-booking-bar-inner">
                    <div className="seat-selection-summary" aria-live="polite">
                        {selectedSeatDetails.length > 0 ? (
                            <>
                                <div className="seat-selection-head">
                                    <strong>
                                        {selectedSeats.length}{" "}
                                        {selectedSeats.length === 1
                                            ? "seat"
                                            : "seats"}
                                    </strong>

                                    {hasPrices && (
                                        <span className="seat-total">
                                            {formatPrice(totalPrice)}
                                        </span>
                                    )}

                                    <button
                                        type="button"
                                        className="seat-clear"
                                        onClick={clearSelection}
                                    >
                                        Clear all
                                    </button>
                                </div>

                                <div className="seat-chips">
                                    {selectedSeatDetails.map((seat) => (
                                        <button
                                            key={seat.id}
                                            type="button"
                                            className="seat-chip"
                                            onClick={() => toggleSeat(seat)}
                                            aria-label={`Remove seat ${seat.seat_label}`}
                                        >
                                            {seat.seat_label}
                                            <span aria-hidden="true">×</span>
                                        </button>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <p className="seat-empty-hint">
                                Tap a seat to select it. You can pick up to{" "}
                                {MAX_SEATS}.
                            </p>
                        )}

                        {notice && (
                            <p className="seat-notice" role="status">
                                {notice}
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        className="seat-continue"
                        disabled={selectedSeats.length === 0 || locking}
                        onClick={handleContinue}
                    >
                        {locking ? "Holding seats..." : "Continue"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Seats;