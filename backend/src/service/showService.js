import ShowRepository from "../respositories/showRepository.js";
import movieRepository from "../respositories/movieRepository.js";
import theaterRepository from "../respositories/theaterRepository.js";

import AppError from "../errors/AppError.js";
import screenRepository from "../respositories/screenRepository.js";


const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const MAX_PRICE = 99999999.99; // DECIMAL(10,2)
const SHOW_STATUSES = ["scheduled", "running", "completed", "cancelled"];
const BOOKING_STATUSES = ["open", "closed"];

// managers may only move a show between these two. running / completed are automatic
const MANUAL_STATUSES = ["scheduled", "cancelled"];


const pad2 = (n) => String(n).padStart(2, "0");


/* ---------------------- helpers for the admin screens ---------------------- */

const todayInTheatreZone = () =>
    new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });

const isRealDate = (value) => {
    if (typeof value !== "string" || !DATE_RE.test(value)) return false;

    const [y, m, d] = value.split("-").map(Number);
    const check = new Date(Date.UTC(y, m - 1, d));

    return check.getUTCMonth() === m - 1 && check.getUTCDate() === d;
};

// no date sent = today
const resolveDate = (value) => {
    if (!value) return todayInTheatreZone();

    if (!isRealDate(value)) {
        throw new AppError("Invalid date. Use YYYY-MM-DD", 400, "INVALID_DATE");
    }

    return value;
};

const toId = (value, label) => {
    if (value === undefined || value === null || value === "") return null;

    const id = Number(value);

    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError(`Invalid ${label}`, 400, "INVALID_ID");
    }

    return id;
};


/* ------------------------------ date helpers ------------------------------ */

// Date object or "YYYY-MM-DD..." string -> "YYYY-MM-DD"
const toDateKey = (value) => {
    if (!value) return null;

    // MySQL DATE or ISO datetime string
    if (typeof value === "string") {
        return value.slice(0, 10);
    }

    // JavaScript Date object: use local date components
    if (value instanceof Date) {
        const year = value.getFullYear();
        const month = pad2(value.getMonth() + 1);
        const day = pad2(value.getDate());

        return `${year}-${month}-${day}`;
    }

    return null;
};

// current time as "YYYY-MM-DD HH:MM:SS" (same format as the show times)
const nowDateTime = () => {
    const d = new Date();

    return (
        `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ` +
        `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
    );
};

// The movie (already loaded) must be allowed to play on the day of this show.
// The "inactive" check is done by the caller.
const assertMovieDates = (movie, startTime) => {

    const showDay = toDateKey(startTime);
    const releaseDay = toDateKey(movie.release_date);

    // not before the release date
    if (releaseDay && showDay < releaseDay) {
        throw new AppError(
            `This movie releases on ${releaseDay}. Shows can't be scheduled before that.`,
            400,
            "BEFORE_RELEASE_DATE"
        );
    }

    // not after the end of its run period (run_days NULL = runs until stopped)
    if (movie.run_days && releaseDay) {

        // noon avoids daylight-saving and timezone edge cases
        const last = new Date(`${releaseDay}T12:00:00`);
        last.setDate(last.getDate() + Number(movie.run_days) - 1);

        const lastDay = `${last.getFullYear()}-${pad2(last.getMonth() + 1)}-${pad2(last.getDate())}`;

        if (showDay > lastDay) {
            throw new AppError(
                `This movie's run ends on ${lastDay}. Shows can't be scheduled after that.`,
                400,
                "AFTER_RUN_PERIOD"
            );
        }
    }
};


// "2026-10-10" + "11:00" (or "11:00:00")  ->  "2026-10-10 11:00:00"  (MySQL DATETIME)
const toDateTime = (date, time) => {
    if (typeof date !== "string" || typeof time !== "string") return null;
    if (!DATE_RE.test(date) || !TIME_RE.test(time)) return null;

    // reject impossible dates such as 2026-02-31
    const [y, m, d] = date.split("-").map(Number);
    const check = new Date(Date.UTC(y, m - 1, d));
    if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;

    return `${date} ${time.length === 5 ? `${time}:00` : time}`;
};


// Shared by createShow and updateShow: validates the request and returns clean values
const validateShowInput = async (theatreId, body, excludeShowId = null) => {

    const {
        movie_id: movieId,
        screen_id: screenId,
        show_date: showDate,
        language,
        start_time: startClock,
        end_time: endClock,
        category_prices: categoryPrices,
        status = "scheduled"
    } = body || {};


    // 1. Required fields

    if (!movieId || !theatreId || !screenId || !showDate || !startClock || !endClock) {
        throw new AppError(
            "Movie, screen, show date, start time and end time are required",
            400,
            "SHOW_DATA_MISSING"
        );
    }

    if (!SHOW_STATUSES.includes(status)) {
        throw new AppError("Invalid show status", 400, "INVALID_SHOW_STATUS");
    }

    if (!language) {
        throw new AppError("Langauge is invalid", 400, "INVALID_LANGUAGE");
    }


    // 2. Date + time -> DATETIME values

    const startTime = toDateTime(showDate, startClock);
    const endTime = toDateTime(showDate, endClock);

    if (!startTime || !endTime) {
        throw new AppError("Invalid show date, start time or end time", 400, "INVALID_SHOW_TIME");
    }

    if (startTime >= endTime) {   // same "YYYY-MM-DD HH:MM:SS" format, so string compare is safe
        throw new AppError("End time must be after start time", 400, "INVALID_SHOW_TIME");
    }

    // a show can't start in the past (it would be "completed" the moment it is saved)
    if (startTime <= nowDateTime()) {
        throw new AppError("The show must start in the future", 400, "SHOW_TIME_PASSED");
    }


    // 3. Movie (loaded once, also used for the release date / run period rules)

    const movie = await movieRepository.findMovieById(movieId);

    if (!movie) {
        throw new AppError("Movie not found", 404, "MOVIE_NOT_FOUND");
    }

    if (movie.status === "inactive") {
        throw new AppError("This movie is inactive and cannot be scheduled", 400, "MOVIE_INACTIVE");
    }

    assertMovieDates(movie, startTime);


    // 4. Theatre

    const theatre = await theaterRepository.findTheaterwithId(theatreId);

    if (!theatre) {
        throw new AppError("Theatre not found", 404, "THEATRE_NOT_FOUND");
    }


    // 5. Screen belongs to this theatre

    const screen = await screenRepository.getScreenById(screenId);

    if (!screen) {
        throw new AppError("Screen not found", 404, "SCREEN_NOT_FOUND");
    }

    if (Number(screen.theatre_id) !== Number(theatreId)) {
        throw new AppError("Screen does not belong to this theatre", 400, "SCREEN_THEATRE_MISMATCH");
    }


    // 6. Seat categories: the real seats of the screen are the source of truth

    if (!Array.isArray(categoryPrices) || categoryPrices.length === 0) {
        throw new AppError("Seat category prices are required", 400, "SHOW_PRICES_MISSING");
    }

    const screenCategories = await ShowRepository.getSeatCategoryCounts(screenId);

    if (screenCategories.length === 0) {
        throw new AppError(
            "This screen has no seats yet. Add seats before scheduling a show",
            400,
            "SCREEN_HAS_NO_SEATS"
        );
    }

    const totalSeats = screenCategories.reduce((sum, c) => sum + c.total_seats, 0);

    if (Number(screen.total_seats) > 0 && totalSeats > Number(screen.total_seats)) {
        throw new AppError(
            `The seat layout has ${totalSeats} seats but the screen capacity is ${screen.total_seats}`,
            409,
            "SCREEN_CAPACITY_EXCEEDED"
        );
    }

    const validTypes = new Set(screenCategories.map((c) => c.seat_type));
    const seen = new Set();

    const prices = categoryPrices.map((item) => {
        const seatType = item?.seat_type;
        const price = Number(item?.price);

        if (!validTypes.has(seatType)) {
            throw new AppError(
                `This screen has no "${seatType}" seats`,
                400,
                "INVALID_SEAT_CATEGORY"
            );
        }

        if (seen.has(seatType)) {
            throw new AppError(
                `The price for "${seatType}" was sent more than once`,
                400,
                "DUPLICATE_SEAT_CATEGORY"
            );
        }
        seen.add(seatType);

        if (
            !Number.isFinite(price) ||
            price <= 0 ||
            price > MAX_PRICE ||
            Math.round(price * 100) / 100 !== price
        ) {
            throw new AppError(
                `The price for "${seatType}" must be above 0 with at most 2 decimals`,
                400,
                "INVALID_SEAT_PRICE"
            );
        }

        return { seat_type: seatType, price };
    });

    const missing = screenCategories
        .filter((c) => !seen.has(c.seat_type))
        .map((c) => c.seat_type);

    if (missing.length) {
        throw new AppError(`Set a price for: ${missing.join(", ")}`, 400, "SEAT_PRICE_MISSING");
    }


    // 7. Friendly early check for an overlapping show

    const overlappingShow = await ShowRepository.findOverlappingShow({
        screenId,
        startTime,
        endTime,
        excludeShowId
    });

    if (overlappingShow) {
        throw new AppError(
            "Another show is already scheduled on this screen during this time",
            409,
            "SHOW_TIME_CONFLICT"
        );
    }

    return { movieId, screenId, startTime, endTime, status, prices, language };
};


// Loads a show and, when theatreId is given, makes sure it belongs to that theatre
const getOwnedShow = async (theatreId, showId = null) => {

    const show = await ShowRepository.getShowById(showId);

    if (!show || (theatreId !== null && Number(show.theatre_id) !== Number(theatreId))) {
        throw new AppError("Show not found", 404, "SHOW_NOT_FOUND");
    }

    return show;
};


class ShowService {

    // Create show (+ its seat category prices)
    async createShow(theatreId, body) {

        // validates everything, including the movie rules (active, release date, run period)
        const input = await validateShowInput(theatreId, body);

        // Show + prices are saved together in ONE transaction
        const result = await ShowRepository.createShowWithPrices(
            {
                movieId: input.movieId,
                theatreId,
                screenId: input.screenId,
                language: input.language,
                startTime: input.startTime,
                endTime: input.endTime,
                status: input.status
            },
            input.prices
        );

        if (result.conflict) {   // another request took the slot
            throw new AppError(
                "Another show is already scheduled on this screen during this time",
                409,
                "SHOW_TIME_CONFLICT"
            );
        }

        return ShowRepository.getShowById(result.showId);   // includes category_prices
    }


    async getPublicShowsByMovie(movieId) {

        return await ShowRepository.getPublicShowsByMovie(movieId);
    }


    // Public: one show. Cancelled shows and shows with closed booking are "not found"
    async getPublicShowById(showId) {

        const show = await ShowRepository.getShowById(showId);

        if (!show || show.status === "cancelled" || show.booking_status !== "open") {
            throw new AppError("Show not found", 404, "SHOW_NOT_FOUND");
        }

        return show;
    }


    // Get all shows of ALL theatres. Admin use only, and NOT used by the admin page any more
    // (it does not scale). Never expose this on a public route.
    async getAllShows() {

        return await ShowRepository.getAllShows();
    }


    // ADMIN list: one day, filtered + paginated
    async getAdminShows(query = {}) {

        const date = resolveDate(query.date);
        const theatreId = toId(query.theatreId, "theatreId");
        const movieId = toId(query.movieId, "movieId");

        const status = query.status || null;

        if (status && !SHOW_STATUSES.includes(status)) {
            throw new AppError("Invalid status", 400, "INVALID_SHOW_STATUS");
        }

        const bookingStatus = query.bookingStatus || null;

        if (bookingStatus && !BOOKING_STATUSES.includes(bookingStatus)) {
            throw new AppError("Invalid booking status", 400, "INVALID_BOOKING_STATUS");
        }

        const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 50);
        const page = Math.max(parseInt(query.page, 10) || 1, 1);
        const search = String(query.search || "").trim().slice(0, 60) || null;

        const { rows, total } = await ShowRepository.findAdminShows({
            date,
            theatreId,
            movieId,
            status,
            bookingStatus,
            search,
            limit,
            offset: (page - 1) * limit
        });

        return {
            shows: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit))
            }
        };
    }


    // ADMIN theatre panel (counts for one day)
    async getAdminTheatreSummary(query = {}) {

        return ShowRepository.getAdminTheatreSummary({
            date: resolveDate(query.date),
            search: String(query.search || "").trim().slice(0, 60) || null
        });
    }


    // ADMIN movie filter (movies that have shows on a day)
    async getAdminMovieSummary(query = {}) {

        return ShowRepository.getAdminMovieSummary({
            date: resolveDate(query.date),
            theatreId: toId(query.theatreId, "theatreId")
        });
    }


    // ADMIN bulk booking. A theatre or a movie is required, so it can never touch every show.
    async updateBookingStatusBulk(body = {}) {

        const bookingStatus = body.booking_status;

        if (!BOOKING_STATUSES.includes(bookingStatus)) {
            throw new AppError(
                "booking_status must be 'open' or 'closed'",
                400,
                "INVALID_BOOKING_STATUS"
            );
        }

        const theatreId = toId(body.theatre_id, "theatre_id");
        const movieId = toId(body.movie_id, "movie_id");
        const date = body.date ? resolveDate(body.date) : null;

        if (!theatreId && !movieId) {
            throw new AppError(
                "Choose a theatre or a movie first",
                400,
                "BULK_SCOPE_REQUIRED"
            );
        }

        if (theatreId) {
            const theatre = await theaterRepository.findTheaterwithId(theatreId);

            if (!theatre) {
                throw new AppError("Theatre not found", 404, "THEATRE_NOT_FOUND");
            }
        }

        if (movieId) {
            const movie = await movieRepository.findMovieById(movieId);

            if (!movie) {
                throw new AppError("Movie not found", 404, "MOVIE_NOT_FOUND");
            }

            if (bookingStatus === "open" && movie.status === "inactive") {
                throw new AppError(
                    "This movie is inactive, so booking cannot be opened",
                    400,
                    "MOVIE_INACTIVE"
                );
            }
        }

        const updated = await ShowRepository.updateBookingStatusBulk({
            bookingStatus,
            theatreId,
            movieId,
            date
        });

        return { updated };
    }


    // Get show by ID  (pass theatreId from the manager routes to check ownership)
    async getShowById(showId, theatreId = null) {

        return await getOwnedShow(theatreId, showId);
    }


    // Manager list: every show of the theatre, with prices
    async getShowsByTheatre(theatreId) {

        return await ShowRepository.getShowsByTheatre(theatreId);
    }


    // Public theatre page: upcoming + running shows for the next 7 days
    async getPublicShowsByTheatre(theatreId) {

        return await ShowRepository.getPublicShowsByTheatre(theatreId);
    }


    // Update show (+ its seat category prices)
    async updateShow(showId, theatreId, body) {

        const existing = await getOwnedShow(theatreId, showId);

        if (["running", "completed", "cancelled"].includes(existing.status)) {
            throw new AppError(
                `A ${existing.status} show cannot be edited`,
                400,
                "SHOW_NOT_EDITABLE"
            );
        }

        // status is changed through its own endpoint, so keep the current one here
        const input = await validateShowInput(
            theatreId,
            { ...body, status: existing.status },
            showId
        );

        const result = await ShowRepository.updateShowWithPrices(
            showId,
            {
                movieId: input.movieId,
                theatreId,
                screenId: input.screenId,
                language: input.language,
                startTime: input.startTime,
                endTime: input.endTime,
                status: existing.status
            },
            input.prices
        );

        if (result.conflict) {
            throw new AppError(
                "Another show is already scheduled on this screen during this time",
                409,
                "SHOW_TIME_CONFLICT"
            );
        }

        return ShowRepository.getShowById(showId);   // includes category_prices
    }


    // Update status. Managers / admin can only cancel an upcoming show or restore a cancelled one.
    // (pass theatreId from the manager routes to check ownership, null for admin)
    async updateShowStatus(showId, status, theatreId = null) {

        if (!MANUAL_STATUSES.includes(status)) {
            throw new AppError(
                "Status can only be set to scheduled or cancelled. Running and completed are automatic",
                400,
                "INVALID_SHOW_STATUS"
            );
        }

        const existing = await getOwnedShow(theatreId, showId);

        if (existing.status === status) {
            return existing;
        }

        if (["running", "completed"].includes(existing.status)) {
            throw new AppError(
                `A ${existing.status} show cannot be changed`,
                400,
                "SHOW_NOT_EDITABLE"
            );
        }

        // restoring a cancelled show: it must still be possible to run it
        if (status === "scheduled") {

            if (existing.start_time <= nowDateTime()) {
                throw new AppError(
                    "This show's start time has already passed, so it cannot be restored",
                    400,
                    "SHOW_TIME_PASSED"
                );
            }

            const movie = await movieRepository.findMovieById(existing.movie_id);

            if (!movie || movie.status === "inactive") {
                throw new AppError(
                    "This movie is inactive, so the show cannot be restored",
                    400,
                    "MOVIE_INACTIVE"
                );
            }

            assertMovieDates(movie, existing.start_time);

            const overlappingShow = await ShowRepository.findOverlappingShow({
                screenId: existing.screen_id,
                startTime: existing.start_time,
                endTime: existing.end_time,
                excludeShowId: showId
            });

            if (overlappingShow) {
                throw new AppError(
                    "Another show is already scheduled on this screen during this time",
                    409,
                    "SHOW_TIME_CONFLICT"
                );
            }
        }

        // a cancelled show must not stay open for booking
        if (status === "cancelled") {
            await ShowRepository.updateBookingStatus(showId, "closed");
        }

        return ShowRepository.updateShowStatus(showId, status);
    }


    // Delete show  (pass theatreId from the manager routes to check ownership)
    async deleteShow(showId, theatreId = null) {

        await getOwnedShow(theatreId, showId);

        await ShowRepository.deleteShow(showId);   // its category prices are deleted with it

        return true;
    }


    // Theatres showing a movie
    async getTheatresByMovie(movieId) {

        const movie = await movieRepository.findMovieById(movieId);

        // inactive movies are not public
        if (!movie || movie.status === "inactive") {
            throw new AppError("Movie not found", 404, "MOVIE_NOT_FOUND");
        }

        const theatres = await ShowRepository.findTheatresShowingMovie(movieId);

        return {
            movie: {
                id: movie.id,
                title: movie.title,
                poster_url: movie.poster_url,
                banner_url: movie.banner_url,
                language: movie.language,
                duration: movie.duration,
                genre: movie.genre,
                certificate: movie.certificate,
                release_date: movie.release_date,
                status: movie.status
            },
            theatres
        };
    }


    // Open / close booking of ONE show.
    // Manager route: pass theatreId (ownership is checked).
    // Admin route: pass null (any theatre).
    async updateBookingStatus(showId, bookingStatus, theatreId = null) {

        if (!BOOKING_STATUSES.includes(bookingStatus)) {
            throw new AppError(
                "booking_status must be 'open' or 'closed'",
                400,
                "INVALID_BOOKING_STATUS"
            );
        }

        const existing = await getOwnedShow(theatreId, showId);

        if (existing.booking_status === bookingStatus) {
            return existing;
        }

        // closing is always allowed. Opening has rules:
        if (bookingStatus === "open") {

            if (existing.status !== "scheduled") {
                throw new AppError(
                    `Booking cannot be opened for a ${existing.status} show`,
                    400,
                    "BOOKING_NOT_ALLOWED"
                );
            }

            if (existing.start_time <= nowDateTime()) {
                throw new AppError(
                    "This show has already started",
                    400,
                    "SHOW_TIME_PASSED"
                );
            }

            const movie = await movieRepository.findMovieById(existing.movie_id);

            if (!movie || movie.status === "inactive") {
                throw new AppError(
                    "This movie is inactive, so booking cannot be opened",
                    400,
                    "MOVIE_INACTIVE"
                );
            }
        }

        return ShowRepository.updateBookingStatus(showId, bookingStatus);
    }


    // Admin: open / close booking for ALL shows of a movie (old route, kept for compatibility)
    // (optionally only one theatre)
    async updateBookingStatusByMovie(movieId, bookingStatus, theatreId = null) {

        if (!BOOKING_STATUSES.includes(bookingStatus)) {
            throw new AppError(
                "booking_status must be 'open' or 'closed'",
                400,
                "INVALID_BOOKING_STATUS"
            );
        }

        const movie = await movieRepository.findMovieById(movieId);

        if (!movie) {
            throw new AppError("Movie not found", 404, "MOVIE_NOT_FOUND");
        }

        if (bookingStatus === "open" && movie.status === "inactive") {
            throw new AppError(
                "This movie is inactive, so booking cannot be opened",
                400,
                "MOVIE_INACTIVE"
            );
        }

        const updated = await ShowRepository.updateBookingStatusByMovie(
            movieId,
            bookingStatus,
            theatreId
        );

        return { updated };
    }

}

export default new ShowService();