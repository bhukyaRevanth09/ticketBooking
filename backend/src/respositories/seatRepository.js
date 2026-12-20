import pool from "../config/db.js";

const SEAT_COLUMNS = `
    id,
    screen_id,
    seat_row,
    seat_number,
    seat_label,
    seat_type,
    gap_after,
    status,
    created_at,
    updated_at
`;

class SeatRepository {

    async findTheatreById(theatreId) {
        const [rows] = await pool.execute(
            `SELECT id FROM theatres WHERE id = ? LIMIT 1`,
            [theatreId]
        );
        return rows[0] || null;
    }

    async findScreenById({ theatreId, screenId }) {
        const [rows] = await pool.execute(
            `SELECT id, theatre_id, name, screen_type, status
             FROM screens
             WHERE id = ? AND theatre_id = ?
             LIMIT 1`,
            [screenId, theatreId]
        );
        return rows[0] || null;
    }

    async createSeat({
        screenId, seatRow, seatNumber, seatLabel, seatType, gapAfter = 0
    }) {
        const [result] = await pool.execute(
            `INSERT INTO seats (
                screen_id, seat_row, seat_number, seat_label,
                seat_type, gap_after, status
             )
             VALUES (?, ?, ?, ?, ?, ?, 'active')`,
            [screenId, seatRow, seatNumber, seatLabel, seatType, gapAfter]
        );
        return this.findById(result.insertId);
    }

    async createBulkSeats(seats) {
        const values = seats.map((s) => [
            s.screenId,
            s.seatRow,
            s.seatNumber,
            s.seatLabel,
            s.seatType,
            s.gapAfter ? 1 : 0,
            "active"
        ]);

        const [result] = await pool.query(
            `INSERT INTO seats (
                screen_id, seat_row, seat_number, seat_label,
                seat_type, gap_after, status
             )
             VALUES ?`,
            [values]
        );

        return {
            affectedRows: result.affectedRows,
            insertId: result.insertId
        };
    }

    async findByScreenId(screenId) {
        const [rows] = await pool.execute(
            `SELECT ${SEAT_COLUMNS}
             FROM seats
             WHERE screen_id = ?
             ORDER BY CHAR_LENGTH(seat_row) ASC, seat_row ASC, seat_number ASC`,
            [screenId]
        );
        return rows;
    }

    async findById(id) {
        const [rows] = await pool.execute(
            `SELECT ${SEAT_COLUMNS} FROM seats WHERE id = ? LIMIT 1`,
            [id]
        );
        return rows[0] || null;
    }

    async findBySeatPosition({ screenId, seatRow, seatNumber }) {
        const [rows] = await pool.execute(
            `SELECT id FROM seats
             WHERE screen_id = ? AND seat_row = ? AND seat_number = ?
             LIMIT 1`,
            [screenId, seatRow, seatNumber]
        );
        return rows[0] || null;
    }

    // Only the fields that were sent are changed
    async updateSeat({ id, seatType, gapAfter }) {
        const fields = [];
        const values = [];

        if (seatType !== undefined) {
            fields.push("seat_type = ?");
            values.push(seatType);
        }
        if (gapAfter !== undefined) {
            fields.push("gap_after = ?");
            values.push(gapAfter ? 1 : 0);
        }
        if (fields.length === 0) return this.findById(id);

        values.push(id);
        await pool.execute(
            `UPDATE seats SET ${fields.join(", ")} WHERE id = ?`,
            values
        );
        return this.findById(id);
    }

    // seat_type for every seat in rows fromRow..toRow (A..Z, then AA..)
    async updateTypeByRowRange({ screenId, fromRow, toRow, seatType }) {
        const [result] = await pool.execute(
            `UPDATE seats
             SET seat_type = ?
             WHERE screen_id = ?
               AND (CHAR_LENGTH(seat_row) > CHAR_LENGTH(?)
                    OR (CHAR_LENGTH(seat_row) = CHAR_LENGTH(?) AND seat_row >= ?))
               AND (CHAR_LENGTH(seat_row) < CHAR_LENGTH(?)
                    OR (CHAR_LENGTH(seat_row) = CHAR_LENGTH(?) AND seat_row <= ?))`,
            [
                seatType, screenId,
                fromRow, fromRow, fromRow,
                toRow, toRow, toRow
            ]
        );
        return result.affectedRows;
    }

    // walkway after seat number N, for every row of the screen
    async updateWalkwayByNumber({ screenId, seatNumber, on }) {
        const [result] = await pool.execute(
            `UPDATE seats
             SET gap_after = ?
             WHERE screen_id = ? AND seat_number = ?`,
            [on ? 1 : 0, screenId, seatNumber]
        );
        return result.affectedRows;
    }

    async updateSeatStatus({ id, status }) {
        const [result] = await pool.execute(
            `UPDATE seats SET status = ? WHERE id = ?`,
            [status, id]
        );
        if (result.affectedRows === 0) return null;
        return this.findById(id);
    }

    async deleteSeat(id) {
        const [result] = await pool.execute(
            `DELETE FROM seats WHERE id = ?`,
            [id]
        );
        return result.affectedRows > 0;
    }

    /* ---------- user booking (seat selection for a show) ---------- */

    async findShowForSeatSelection(showId) {
        const [rows] = await pool.execute(
            `
            SELECT
                s.id AS show_id,
                s.screen_id,
                s.movie_id,
                s.theatre_id,
                s.start_time,
                s.end_time,
                s.status AS show_status,
                sc.name AS screen_name,
                sc.screen_type,
                sc.projection_format,
                sc.projection_technology
            FROM shows s
            JOIN screens sc ON sc.id = s.screen_id
            WHERE s.id = ?
              AND sc.theatre_id = s.theatre_id
            LIMIT 1
            `,
            [showId]
        );

        return rows[0] || null;
    }

    // Find active seats for the selected screen
    async findActiveSeatsByScreenId(screenId) {
        const [rows] = await pool.execute(
            `
            SELECT
                ${SEAT_COLUMNS}
            FROM seats
            WHERE screen_id = ?
              AND status = 'active'
            ORDER BY
                CHAR_LENGTH(seat_row),
                seat_row,
                seat_number
            `,
            [screenId]
        );

        return rows;
    }

    // IDs of seats already held or booked for this show.
    // Needs the booking_seats table (seat_status: held / booked / released).


    // IDs of seats currently unavailable for this show.
async findBookedSeatIdsByShowId(showId) {
    const [rows] = await pool.execute(
        `
        SELECT DISTINCT bs.seat_id
        FROM booking_seats bs
        INNER JOIN bookings b
            ON b.id = bs.booking_id
        WHERE bs.show_id = ?
          AND (
                (
                    b.status = 'confirmed'
                    AND bs.seat_status = 'booked'
                )
                OR
                (
                    b.status = 'pending'
                    AND b.expires_at > NOW()
                    AND bs.seat_status = 'held'
                )
          )
        `,
        [showId]
    );

    return rows.map((row) => Number(row.seat_id));
}

    // Price of each seat category for this show.
    // Rename the table / columns if yours are different.
    async findPricesByShowId(showId) {
        const [rows] = await pool.execute(
            `
            SELECT seat_type, price
            FROM show_category_prices
            WHERE show_id = ?
            `,
            [showId]
        );

        return rows;
    }
}

export default new SeatRepository();