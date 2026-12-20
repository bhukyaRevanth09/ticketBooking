import redisClient from "../config/redis.js";
import { verifyLock, releaseSeats } from "../utils/seatLock.js";
import AppError from "../errors/AppError.js";
import bookingRepository from "../respositories/bookingRepository.js";
import ShowRepository from "../respositories/showRepository.js";
import movieRepository from "../respositories/movieRepository.js";

const MAX_SEATS = 12;

// Too little hold time left to start a payment safely
const MIN_PAYMENT_SECONDS = 60;

// The seat lock token is kept in Redis (not MySQL) so the booking can release its locks later
const TOKEN_EXTRA_SECONDS = 60 * 60;
const tokenKey = (bookingId) => `booking-lock-token:${bookingId}`;


const toPositiveInt = (value) => {
    const n = Number(value);
    return Number.isInteger(n) && n > 0 ? n : null;
};


// Frees the Redis seat locks that belong to this booking (best effort)
const releaseBookingLocks = async (bookingId, showId) => {

    const token = await redisClient.get(tokenKey(bookingId));

    if (!token) return;   // already expired in Redis, nothing to free

    await releaseSeats({ showId, lockToken: token });
    await redisClient.del(tokenKey(bookingId));
};


const bookingService = {

    // Creates a PENDING booking. The client sends only ids; the price is calculated here.
    // The booking is held for as long as the seat lock has left (5 minutes in total).
    async createPendingBooking(userId, body = {}) {

        const showId = toPositiveInt(body.show_id);

        const lockToken =
            typeof body.lock_token === "string"
                ? body.lock_token
                : "";

        const seatIds = Array.isArray(body.seat_ids)
            ? [...new Set(body.seat_ids.map(toPositiveInt))]
            : [];

        // 1. Validate request
        if (
            !showId ||
            !lockToken ||
            seatIds.length === 0 ||
            seatIds.includes(null)
        ) {
            throw new AppError(
                "show_id, seat_ids and lock_token are required",
                400,
                "VALIDATION_ERROR"
            );
        }

        if (seatIds.length > MAX_SEATS) {
            throw new AppError(
                `Maximum ${MAX_SEATS} seats allowed`,
                400,
                "TOO_MANY_SEATS"
            );
        }

        // 2. Validate show
        const show = await ShowRepository.getShowById(showId);

        if (
            !show ||
            show.status !== "scheduled" ||
            show.booking_status !== "open"
        ) {
            throw new AppError(
                "Booking is not available for this show",
                400,
                "BOOKING_NOT_OPEN"
            );
        }

        // 3. Validate movie
        const movie = await movieRepository.findMovieById(show.movie_id);

        if (!movie || movie.status === "inactive") {
            throw new AppError(
                "Movie is not available",
                400,
                "MOVIE_INACTIVE"
            );
        }

        // 4. Verify Redis locks. expiresIn = seconds the lock still has.
        const lock = await verifyLock({
            showId,
            seatIds,
            lockToken
        });

        if (!lock.valid) {
            throw new AppError(
                "Your seat lock has expired or seats are no longer available",
                409,
                "SEAT_LOCK_INVALID"
            );
        }

        // The booking lives exactly as long as the lock (no extension)
        const holdSeconds = lock.expiresIn;

        if (holdSeconds < MIN_PAYMENT_SECONDS) {
            throw new AppError(
                "Your seat hold is about to expire. Please choose your seats again.",
                409,
                "SEAT_LOCK_EXPIRING"
            );
        }

        // 5. Validate seats from MySQL
        const seats = await bookingRepository.getActiveSeats(
            show.screen_id,
            seatIds
        );

        if (seats.length !== seatIds.length) {
            throw new AppError(
                "One or more selected seats are invalid",
                400,
                "INVALID_SEATS"
            );
        }

        // 6. Get seat prices
        const priceRows = await ShowRepository.getCategoryPrices(showId);

        const priceByType = new Map(
            priceRows.map((row) => [
                row.seat_type,
                Number(row.price)
            ])
        );

        const pricedSeats = seats.map((seat) => {
            const price = priceByType.get(seat.seat_type);

            if (price === undefined) {
                throw new AppError(
                    `Price missing for ${seat.seat_type} seats`,
                    400,
                    "SHOW_PRICE_MISSING"
                );
            }

            return {
                id: seat.id,
                seat_type: seat.seat_type,
                price
            };
        });

        // 7. Calculate total
        const totalAmount = Math.round(
            pricedSeats.reduce((sum, seat) => sum + seat.price, 0) * 100
        ) / 100;

        // 8. Create pending booking in MySQL
        const result = await bookingRepository.createPendingBooking({
            userId,
            showId,
            seats: pricedSeats,
            totalAmount,
            holdSeconds
        });

        if (result.conflict) {
            throw new AppError(
                "One or more seats have already been booked",
                409,
                "SEAT_ALREADY_BOOKED"
            );
        }

        // 9. Remember which lock token belongs to this booking (needed to release it later)
        await redisClient
            .set(tokenKey(result.bookingId), lockToken, {
                EX: holdSeconds + TOKEN_EXTRA_SECONDS
            })
            .catch((e) => console.error("Could not store booking lock token:", e.message));

        return {
            bookingId: result.bookingId,
            totalAmount,
            holdSeconds
        };
    },


    async getBooking(bookingId, userId) {

        const booking = await bookingRepository.findUserBooking(bookingId, userId);

        if (!booking) {
            throw new AppError("Booking not found", 404, "BOOKING_NOT_FOUND");
        }

        return booking;
    },


    // "My bookings" list. tab = upcoming | past | cancelled
    async listMyBookings(userId, query = {}) {

        const tab = ["upcoming", "past", "cancelled"].includes(query.tab)
            ? query.tab
            : "upcoming";

        const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 20);
        const page = Math.max(parseInt(query.page, 10) || 1, 1);

        const { rows, total } = await bookingRepository.findUserBookings(userId, {
            tab,
            limit,
            offset: (page - 1) * limit
        });

        return {
            bookings: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit))
            }
        };
    },


    // The user cancelled during payment. Releases the seats everywhere:
    // bookings (cancelled), booking_seats (deleted) and the Redis locks.
    async cancelPendingBooking(bookingId, userId) {

        const result = await bookingRepository.cancelPendingBooking(bookingId, userId);

        if (result.notFound) {
            throw new AppError("Booking not found", 404, "BOOKING_NOT_FOUND");
        }

        // money was received: it is being confirmed, so it must not be released
        if (result.paid) {
            throw new AppError(
                "Your payment was received and your booking is being confirmed.",
                409,
                "BOOKING_PAYMENT_RECEIVED"
            );
        }

        if (result.status === "confirmed") {
            throw new AppError(
                "This booking is already confirmed.",
                409,
                "BOOKING_ALREADY_CONFIRMED"
            );
        }

        // already cancelled / expired earlier: nothing more to do (safe to call twice)
        if (!result.cancelled) {
            return { released: true, alreadyReleased: true };
        }

        // MySQL is done. Free the Redis locks too (they also expire on their own).
        await releaseBookingLocks(bookingId, result.showId).catch((e) =>
            console.error("Seat lock release failed:", e.message)
        );

        return { released: true, alreadyReleased: false };
    },


    // Called after payment is confirmed. Best effort: locks also expire on their own.
    async releaseSeatLocks(bookingId) {

        const rows = await bookingRepository.getLockInfo(bookingId);

        if (rows.length === 0) return;

        await releaseBookingLocks(bookingId, rows[0].show_id);
    }
};

export default bookingService;