import AppError from "../errors/AppError.js";
import seatRepository from "../respositories/seatRepository.js";
import { lockSeats, getLockedSeats } from "../utils/seatLock.js";

// compare row names: A < B < Z < AA < AB
const compareRows = (a, b) => a.length - b.length || a.localeCompare(b);

// Keep equal to MAX_SEATS in Seats.jsx
const MAX_SEATS_PER_BOOKING = 10;

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class SeatService {

    allowedSeatTypes = ["regular", "premium", "recliner"];
    allowedStatuses = ["active", "inactive"];

    /* ---------- validators ---------- */

    validateId(id, fieldName = "ID") {
        if (
            id === undefined || id === null || id === "" ||
            !Number.isInteger(Number(id)) || Number(id) <= 0
        ) {
            throw new AppError(
                `Valid ${fieldName} is required`,
                400,
                `INVALID_${fieldName.toUpperCase()}`
            );
        }
        return Number(id);
    }

    validateSeatRow(seatRow) {
        if (!seatRow || typeof seatRow !== "string") {
            throw new AppError("Seat row is required", 400, "SEAT_ROW_REQUIRED");
        }
        const row = seatRow.trim().toUpperCase();

        if (row.length < 1 || row.length > 10) {
            throw new AppError(
                "Seat row must contain between 1 and 10 characters",
                400,
                "INVALID_SEAT_ROW"
            );
        }
        if (!/^[A-Z]+$/.test(row)) {
            throw new AppError(
                "Seat row must contain only letters",
                400,
                "INVALID_SEAT_ROW"
            );
        }
        return row;
    }

    validateSeatNumber(seatNumber) {
        if (
            seatNumber === undefined || seatNumber === null || seatNumber === "" ||
            !Number.isInteger(Number(seatNumber)) || Number(seatNumber) <= 0
        ) {
            throw new AppError(
                "Valid seat number is required",
                400,
                "INVALID_SEAT_NUMBER"
            );
        }
        return Number(seatNumber);
    }

    validateSeatType(seatType = "regular") {
        if (typeof seatType !== "string") {
            throw new AppError("Invalid seat type", 400, "INVALID_SEAT_TYPE");
        }
        const type = seatType.trim().toLowerCase();

        if (!this.allowedSeatTypes.includes(type)) {
            throw new AppError(
                "Seat type must be regular, premium or recliner",
                400,
                "INVALID_SEAT_TYPE"
            );
        }
        return type;
    }

    validateStatus(status) {
        if (!this.allowedStatuses.includes(status)) {
            throw new AppError(
                "Status must be active or inactive",
                400,
                "INVALID_STATUS"
            );
        }
        return status;
    }

    // walkway flag: true/false/1/0 (undefined = not sent)
    validateGapAfter(gapAfter) {
        if (gapAfter === undefined) return undefined;
        if (typeof gapAfter !== "boolean" && gapAfter !== 0 && gapAfter !== 1) {
            throw new AppError(
                "gapAfter must be true or false",
                400,
                "INVALID_GAP_AFTER"
            );
        }
        return Boolean(gapAfter);
    }

    async validateScreen({ theatreId, screenId }) {
        const validTheatreId = this.validateId(theatreId, "THEATRE_ID");
        const validScreenId = this.validateId(screenId, "SCREEN_ID");

        const theatre = await seatRepository.findTheatreById(validTheatreId);
        if (!theatre) {
            throw new AppError("Theatre not found", 404, "THEATRE_NOT_FOUND");
        }

        const screen = await seatRepository.findScreenById({
            theatreId: validTheatreId,
            screenId: validScreenId
        });
        if (!screen) {
            throw new AppError(
                "Screen not found for this theatre",
                404,
                "SCREEN_NOT_FOUND"
            );
        }

        return { theatreId: validTheatreId, screenId: validScreenId, screen };
    }

    /* ---------- create ---------- */

    async createSeat({
        theatreId, screenId, seatRow, seatNumber, seatType, gapAfter
    }) {
        const { screenId: validScreenId } =
            await this.validateScreen({ theatreId, screenId });

        const validSeatRow = this.validateSeatRow(seatRow);
        const validSeatNumber = this.validateSeatNumber(seatNumber);
        const validSeatType = this.validateSeatType(seatType);
        const validGapAfter = this.validateGapAfter(gapAfter);

        const existing = await seatRepository.findBySeatPosition({
            screenId: validScreenId,
            seatRow: validSeatRow,
            seatNumber: validSeatNumber
        });
        if (existing) {
            throw new AppError(
                "Seat already exists in this screen",
                409,
                "SEAT_ALREADY_EXISTS"
            );
        }

        return seatRepository.createSeat({
            screenId: validScreenId,
            seatRow: validSeatRow,
            seatNumber: validSeatNumber,
            seatLabel: `${validSeatRow}${validSeatNumber}`,
            seatType: validSeatType,
            gapAfter: validGapAfter ? 1 : 0
        });
    }

    async createBulkSeats({ theatreId, screenId, rows }) {
        const { screenId: validScreenId } =
            await this.validateScreen({ theatreId, screenId });

        if (!Array.isArray(rows) || rows.length === 0) {
            throw new AppError(
                "Rows must be a non-empty array",
                400,
                "INVALID_ROWS"
            );
        }
        if (rows.length > 100) {
            throw new AppError(
                "Maximum 100 rows are allowed per request",
                400,
                "TOO_MANY_ROWS"
            );
        }

        const seats = [];

        for (const rowData of rows) {
            const seatRow = this.validateSeatRow(rowData.row);
            const startNumber = this.validateSeatNumber(rowData.startNumber);
            const endNumber = this.validateSeatNumber(rowData.endNumber);

            if (endNumber < startNumber) {
                throw new AppError(
                    "endNumber must be greater than or equal to startNumber",
                    400,
                    "INVALID_SEAT_RANGE"
                );
            }
            if (endNumber - startNumber + 1 > 100) {
                throw new AppError(
                    "Maximum 100 seats are allowed per row",
                    400,
                    "TOO_MANY_SEATS"
                );
            }

            const seatType = this.validateSeatType(rowData.seatType);

            // walkways: seat numbers after which a walking gap sits
            const rawGaps = rowData.gapAfter ?? [];
            if (!Array.isArray(rawGaps)) {
                throw new AppError(
                    "gapAfter must be an array of seat numbers",
                    400,
                    "INVALID_GAP_AFTER"
                );
            }
            const gapSet = new Set(
                rawGaps.map((g) => {
                    const n = Number(g);
                    if (!Number.isInteger(n) || n < startNumber || n >= endNumber) {
                        throw new AppError(
                            `Walkway must be after a seat from ${startNumber} to ${endNumber - 1}`,
                            400,
                            "INVALID_GAP_AFTER"
                        );
                    }
                    return n;
                })
            );

            for (let number = startNumber; number <= endNumber; number++) {
                seats.push({
                    screenId: validScreenId,
                    seatRow,
                    seatNumber: number,
                    seatLabel: `${seatRow}${number}`,
                    seatType,
                    gapAfter: gapSet.has(number)
                });
            }
        }

        if (seats.length > 500) {
            throw new AppError(
                "Maximum 500 seats are allowed per request",
                400,
                "TOO_MANY_SEATS"
            );
        }

        // duplicates inside the request
        const unique = new Set();
        for (const seat of seats) {
            const key = `${seat.seatRow}-${seat.seatNumber}`;
            if (unique.has(key)) {
                throw new AppError(
                    `Duplicate seat found: ${seat.seatLabel}`,
                    409,
                    "DUPLICATE_SEAT"
                );
            }
            unique.add(key);
        }

        // seats already in the database
        for (const seat of seats) {
            const existing = await seatRepository.findBySeatPosition({
                screenId: validScreenId,
                seatRow: seat.seatRow,
                seatNumber: seat.seatNumber
            });
            if (existing) {
                throw new AppError(
                    `Seat ${seat.seatLabel} already exists`,
                    409,
                    "SEAT_ALREADY_EXISTS"
                );
            }
        }

        return seatRepository.createBulkSeats(seats);
    }

    /* ---------- read ---------- */

    async getSeatsByScreen({ theatreId, screenId }) {
        const { screenId: validScreenId } =
            await this.validateScreen({ theatreId, screenId });

        return seatRepository.findByScreenId(validScreenId);
    }

    async getSeatById({ theatreId, screenId, seatId }) {
        const { screenId: validScreenId } =
            await this.validateScreen({ theatreId, screenId });

        const validSeatId = this.validateId(seatId, "SEAT_ID");
        const seat = await seatRepository.findById(validSeatId);

        if (!seat || Number(seat.screen_id) !== validScreenId) {
            throw new AppError(
                "Seat not found in this screen",
                404,
                "SEAT_NOT_FOUND"
            );
        }
        return seat;
    }

    /* ---------- update ---------- */

    // seatType and gapAfter are optional but at least one is required.
    // Fields that are not sent are NOT changed.
    async updateSeat({ theatreId, screenId, seatId, seatType, gapAfter }) {
        const seat = await this.getSeatById({ theatreId, screenId, seatId });

        const changes = {};
        if (seatType !== undefined) {
            changes.seatType = this.validateSeatType(seatType);
        }
        if (gapAfter !== undefined) {
            changes.gapAfter = this.validateGapAfter(gapAfter);
        }
        if (Object.keys(changes).length === 0) {
            throw new AppError(
                "Send at least one of seatType or gapAfter",
                400,
                "NOTHING_TO_UPDATE"
            );
        }

        return seatRepository.updateSeat({ id: seat.id, ...changes });
    }

    // Category for a range of rows, e.g. A to E = regular
    async updateTypeByRowRange({
        theatreId, screenId, fromRow, toRow, seatType
    }) {
        const { screenId: validScreenId } =
            await this.validateScreen({ theatreId, screenId });

        const from = this.validateSeatRow(fromRow);
        const to = this.validateSeatRow(toRow);
        if (seatType === undefined) {
            throw new AppError("Seat type is required", 400, "INVALID_SEAT_TYPE");
        }
        const type = this.validateSeatType(seatType);

        if (compareRows(to, from) < 0) {
            throw new AppError(
                "The last row must not come before the first row",
                400,
                "INVALID_ROW_RANGE"
            );
        }

        const affected = await seatRepository.updateTypeByRowRange({
            screenId: validScreenId,
            fromRow: from,
            toRow: to,
            seatType: type
        });

        if (affected === 0) {
            throw new AppError(
                `No seats found from row ${from} to ${to}`,
                404,
                "NO_SEATS_IN_RANGE"
            );
        }
        return { affectedRows: affected };
    }

    // Walkway after seat number N, for every row of the screen
    async setWalkway({ theatreId, screenId, number, on }) {
        const { screenId: validScreenId } =
            await this.validateScreen({ theatreId, screenId });

        const seatNumber = this.validateSeatNumber(number);
        const flag = this.validateGapAfter(on);
        if (flag === undefined) {
            throw new AppError("on must be true or false", 400, "INVALID_GAP_AFTER");
        }

        const affected = await seatRepository.updateWalkwayByNumber({
            screenId: validScreenId,
            seatNumber,
            on: flag
        });

        if (affected === 0) {
            throw new AppError(
                `No seats numbered ${seatNumber} in this screen`,
                404,
                "NO_SEATS_WITH_NUMBER"
            );
        }
        return { affectedRows: affected };
    }

    async updateSeatStatus({ theatreId, screenId, seatId, status }) {
        const seat = await this.getSeatById({ theatreId, screenId, seatId });
        const validStatus = this.validateStatus(status);

        return seatRepository.updateSeatStatus({
            id: seat.id,
            status: validStatus
        });
    }

    /* ---------- delete ---------- */

    async deleteSeat({ theatreId, screenId, seatId }) {
        const seat = await this.getSeatById({ theatreId, screenId, seatId });
        await seatRepository.deleteSeat(seat.id);
        return true;
    }

    /* ---------- user booking: seat map and seat lock ---------- */

    // A lock token must be a UUID, anything else is ignored
    cleanLockToken(lockToken) {
        return typeof lockToken === "string" && UUID_PATTERN.test(lockToken)
            ? lockToken
            : undefined;
    }

    async getSeatsForShow({ showId, lockToken }) {
        const validShowId = this.validateId(showId, "SHOW_ID");
        const ownToken = this.cleanLockToken(lockToken);

        // Find show and its associated screen
        const show = await seatRepository.findShowForSeatSelection(validShowId);

        if (!show) {
            throw new AppError("Show not found", 404, "SHOW_NOT_FOUND");
        }

        // Only scheduled shows can be booked
        if (show.show_status !== "scheduled") {
            throw new AppError(
                "Booking is not open for this show",
                400,
                "SHOW_NOT_BOOKABLE"
            );
        }

        // Seats, prices and taken seats are independent, so fetch together
        const [seats, prices, bookedSeatIds] = await Promise.all([
            seatRepository.findActiveSeatsByScreenId(show.screen_id),
            seatRepository.findPricesByShowId(validShowId),
            seatRepository.findBookedSeatIdsByShowId(validShowId)
        ]);

        // Seats other users are holding right now. If Redis is down the
        // seat map still loads; the lock step itself will still protect us.
        let lockedSeats = new Map();
        try {
            lockedSeats = await getLockedSeats({
                showId: validShowId,
                seatIds: seats.map((seat) => seat.id)
            });
        } catch (error) {
            console.error("Could not read seat locks:", error);
        }

        // { regular: 170, premium: 250, recliner: 330 }
        const priceByType = {};
        prices.forEach((row) => {
            priceByType[row.seat_type] = Number(row.price);
        });

        const bookedSet = new Set(bookedSeatIds);

        // Attach price and availability to every seat
        const seatsWithDetails = seats.map((seat) => {
            const holder = lockedSeats.get(Number(seat.id));

            return {
                ...seat,
                price: priceByType[seat.seat_type] ?? null,
                is_booked: bookedSet.has(Number(seat.id)),
                // held by SOMEONE ELSE (the user's own held seats stay free)
                is_locked: Boolean(holder) && holder !== ownToken
            };
        });

        return {
            show,
            seats: seatsWithDetails
        };
    }

    // Hold the chosen seats for a few minutes (all-or-nothing, in Redis)
    async lockSeatsForShow({ showId, seatIds, lockToken }) {
        const validShowId = this.validateId(showId, "SHOW_ID");

        if (!Array.isArray(seatIds) || seatIds.length === 0) {
            throw new AppError(
                "Select at least one seat",
                400,
                "NO_SEATS_SELECTED"
            );
        }

        const uniqueSeatIds = [...new Set(seatIds.map(Number))];

        if (uniqueSeatIds.some((id) => !Number.isInteger(id) || id <= 0)) {
            throw new AppError("Invalid seat selection", 400, "INVALID_SEATS");
        }

        if (uniqueSeatIds.length > MAX_SEATS_PER_BOOKING) {
            throw new AppError(
                `You can book up to ${MAX_SEATS_PER_BOOKING} seats at a time`,
                400,
                "TOO_MANY_SEATS"
            );
        }

        // Show must exist and be open for booking
        const show = await seatRepository.findShowForSeatSelection(validShowId);

        if (!show) {
            throw new AppError("Show not found", 404, "SHOW_NOT_FOUND");
        }

        if (show.show_status !== "scheduled") {
            throw new AppError(
                "Booking is not open for this show",
                400,
                "SHOW_NOT_BOOKABLE"
            );
        }

        // Every requested seat must be an active seat of THIS show's screen
        const screenSeats = await seatRepository.findActiveSeatsByScreenId(
            show.screen_id
        );
        const screenSeatIds = new Set(
            screenSeats.map((seat) => Number(seat.id))
        );

        if (!uniqueSeatIds.every((id) => screenSeatIds.has(id))) {
            throw new AppError("Invalid seat selection", 400, "INVALID_SEATS");
        }

        // Already held or booked in MySQL?
        const bookedIds = new Set(
            await seatRepository.findBookedSeatIdsByShowId(validShowId)
        );

        if (uniqueSeatIds.some((id) => bookedIds.has(id))) {
            throw new AppError(
                "Some of these seats are no longer available",
                409,
                "SEATS_UNAVAILABLE"
            );
        }

        // The race-condition guard: atomic all-or-nothing lock in Redis
        const result = await lockSeats({
            showId: validShowId,
            seatIds: uniqueSeatIds,
            lockToken: this.cleanLockToken(lockToken)
        });

        if (!result.locked) {
            throw new AppError(
                "Some of these seats were just taken by another user",
                409,
                "SEATS_UNAVAILABLE"
            );
        }

        return {
            lockToken: result.lockToken,
            expiresIn: result.expiresIn
        };
    }
}

export default new SeatService();