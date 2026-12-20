
import pool from "../config/db.js";

const bookingRepository = {

    // Seats that belong to this screen and can be sold
    async getActiveSeats(screenId, seatIds) {

        const [rows] = await pool.query(
            `SELECT id, seat_label, seat_type
             FROM seats
             WHERE screen_id = ?
               AND status = 'active'
               AND id IN (?)`,
            [screenId, seatIds]
        );

        return rows;
    },


    // Creates a PENDING booking + its seats in ONE transaction.
    // Seats are initially held.
    async createPendingBooking({
        userId,
        showId,
        seats,
        totalAmount,
        holdSeconds
    }) {

        const conn = await pool.getConnection();

        try {

            await conn.beginTransaction();

            const seatIds = seats.map((s) => s.id);

            // Find stale bookings associated with these seats.
            // Never expire a booking that already has a captured payment.
            const [stale] = await conn.query(
                `SELECT DISTINCT b.id
                 FROM bookings b
                 INNER JOIN booking_seats bs
                    ON bs.booking_id = b.id
                 WHERE bs.show_id = ?
                   AND bs.seat_id IN (?)
                   AND (
                        b.status IN ('cancelled', 'expired')
                        OR (
                            b.status = 'pending'
                            AND (
                                b.expires_at <= NOW()
                                OR b.user_id = ?
                            )
                            AND NOT EXISTS (
                                SELECT 1
                                FROM payments p
                                WHERE p.booking_id = b.id
                                  AND p.status = 'captured'
                            )
                        )
                   )
                 FOR UPDATE`,
                [showId, seatIds, userId]
            );

            if (stale.length > 0) {

                const staleIds = stale.map((r) => r.id);

                // Release seats instead of deleting booking history.
                await conn.query(
                    `UPDATE booking_seats
                     SET seat_status = 'released',
                         released_at = COALESCE(released_at, NOW())
                     WHERE booking_id IN (?)
                       AND seat_status = 'held'`,
                    [staleIds]
                );

                // Mark earlier pending bookings as expired.
                await conn.query(
                    `UPDATE bookings
                     SET status = 'expired'
                     WHERE id IN (?)
                       AND status = 'pending'`,
                    [staleIds]
                );

                // Fail unpaid payment attempts.
                await conn.query(
                    `UPDATE payments
                     SET status = 'failed',
                         failure_reason = 'Booking expired or replaced'
                     WHERE booking_id IN (?)
                       AND status IN ('created', 'authorized')`,
                    [staleIds]
                );
            }

            // Create new pending booking.
            const [result] = await conn.execute(
                `INSERT INTO bookings
                 (user_id, show_id, total_amount, status, expires_at)
                 VALUES (?, ?, ?, 'pending',
                         DATE_ADD(NOW(), INTERVAL ? SECOND))`,
                [userId, showId, totalAmount, holdSeconds]
            );

            const bookingId = result.insertId;

            // Insert selected seats with held status.
            await conn.query(
                `INSERT INTO booking_seats
                 (booking_id, show_id, seat_id, price, seat_status)
                 VALUES ?`,
                [
                    seats.map((s) => [
                        bookingId,
                        showId,
                        s.id,
                        s.price,
                        "held"
                    ])
                ]
            );

            await conn.commit();

            return { bookingId };

        } catch (error) {

            await conn.rollback();

            if (error.code === "ER_DUP_ENTRY") {
                return { conflict: true };
            }

            throw error;

        } finally {

            conn.release();
        }
    },


    // User cancels during payment.
    // Booking -> cancelled
    // booking_seats -> released
    // unpaid payment records -> failed
    // Already paid bookings are never released.
    async cancelPendingBooking(bookingId, userId) {

        const conn = await pool.getConnection();

        try {

            await conn.beginTransaction();

            const [rows] = await conn.execute(
                `SELECT id, show_id, status
                 FROM bookings
                 WHERE id = ? AND user_id = ?
                 FOR UPDATE`,
                [bookingId, userId]
            );

            const booking = rows[0];

            if (!booking) {
                await conn.rollback();
                return { notFound: true };
            }

            if (booking.status !== "pending") {
                await conn.rollback();

                return {
                    status: booking.status,
                    showId: booking.show_id
                };
            }

            // Do not cancel a booking if payment is already captured.
            const [paid] = await conn.execute(
                `SELECT id
                 FROM payments
                 WHERE booking_id = ?
                   AND status = 'captured'
                 LIMIT 1`,
                [bookingId]
            );

            if (paid.length > 0) {
                await conn.rollback();
                return { paid: true };
            }

            // Get seat IDs before releasing them.
            const [seatRows] = await conn.execute(
                `SELECT seat_id
                 FROM booking_seats
                 WHERE booking_id = ?`,
                [bookingId]
            );

            // Release seats instead of deleting records.
            await conn.execute(
                `UPDATE booking_seats
                 SET seat_status = 'released',
                     released_at = NOW()
                 WHERE booking_id = ?
                   AND seat_status = 'held'`,
                [bookingId]
            );

            // Cancel booking.
            await conn.execute(
                `UPDATE bookings
                 SET status = 'cancelled'
                 WHERE id = ?`,
                [bookingId]
            );

            // Fail unpaid payment attempts.
            await conn.execute(
                `UPDATE payments
                 SET status = 'failed',
                     failure_reason = 'Cancelled by user'
                 WHERE booking_id = ?
                   AND status IN ('created', 'authorized')`,
                [bookingId]
            );

            await conn.commit();

            return {
                cancelled: true,
                showId: booking.show_id,
                seatIds: seatRows.map((r) => r.seat_id)
            };

        } catch (error) {

            await conn.rollback();
            throw error;

        } finally {

            conn.release();
        }
    },


    // Expire pending bookings whose hold time has ended.
    // Release seats and fail unpaid payment attempts.
    async expireStalePending(limit = 200) {

        const conn = await pool.getConnection();

        try {

            await conn.beginTransaction();

            const safeLimit = Math.max(
                1,
                Math.min(1000, Math.floor(Number(limit) || 200))
            );

            const [rows] = await conn.query(
                `SELECT b.id
                 FROM bookings b
                 WHERE b.status = 'pending'
                   AND b.expires_at <= NOW()
                   AND NOT EXISTS (
                        SELECT 1
                        FROM payments p
                        WHERE p.booking_id = b.id
                          AND p.status = 'captured'
                   )
                 ORDER BY b.id
                 LIMIT ${safeLimit}
                 FOR UPDATE`
            );

            if (rows.length === 0) {
                await conn.commit();
                return 0;
            }

            const ids = rows.map((r) => r.id);

            // Release seats instead of deleting booking_seats.
            await conn.query(
                `UPDATE booking_seats
                 SET seat_status = 'released',
                     released_at = NOW()
                 WHERE booking_id IN (?)
                   AND seat_status = 'held'`,
                [ids]
            );

            // Mark bookings expired.
            await conn.query(
                `UPDATE bookings
                 SET status = 'expired'
                 WHERE id IN (?)
                   AND status = 'pending'`,
                [ids]
            );

            // Fail unpaid payment attempts.
            await conn.query(
                `UPDATE payments
                 SET status = 'failed',
                     failure_reason = 'Booking expired'
                 WHERE booking_id IN (?)
                   AND status IN ('created', 'authorized')`,
                [ids]
            );

            await conn.commit();

            return ids.length;

        } catch (error) {

            await conn.rollback();
            throw error;

        } finally {

            conn.release();
        }
    },


    // One booking of this user, with show details and seats.
    async findUserBooking(bookingId, userId) {

        const [rows] = await pool.execute(
            `SELECT b.id, b.status, b.total_amount, b.show_id,
                    DATE_FORMAT(s.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
                    m.title AS movie_title,
                    m.poster_url AS movie_poster,
                    t.name AS theatre_name,
                    t.city AS theatre_city,
                    sc.name AS screen_name
             FROM bookings b
             INNER JOIN shows s ON s.id = b.show_id
             INNER JOIN movies m ON m.id = s.movie_id
             INNER JOIN theatres t ON t.id = s.theatre_id
             INNER JOIN screens sc ON sc.id = s.screen_id
             WHERE b.id = ? AND b.user_id = ?`,
            [bookingId, userId]
        );

        if (!rows[0]) return null;

        const [seats] = await pool.execute(
            `SELECT
                st.id AS seat_id,
                st.seat_label,
                st.seat_type,
                bs.price
             FROM booking_seats bs
             INNER JOIN seats st ON st.id = bs.seat_id
             WHERE bs.booking_id = ?
             ORDER BY st.seat_row, st.seat_number`,
            [bookingId]
        );

        return {
            ...rows[0],
            total_amount: Number(rows[0].total_amount),
            seats: seats.map((x) => ({
                seat_id: x.seat_id,
                seat_label: x.seat_label,
                seat_type: x.seat_type,
                price: Number(x.price)
            }))
        };
    },


    // My bookings.
    // Confirmed bookings and cancelled bookings that were paid.
    async findUserBookings(userId, {
        tab = "upcoming",
        limit = 10,
        offset = 0
    }) {

        const where = ["b.user_id = ?"];
        const params = [userId];

        if (tab === "cancelled") {

            where.push(
                "b.status = 'cancelled'",
                `EXISTS (
                    SELECT 1
                    FROM payments p
                    WHERE p.booking_id = b.id
                      AND p.status IN ('captured', 'refunded')
                )`
            );

        } else if (tab === "past") {

            where.push(
                "b.status = 'confirmed'",
                "s.start_time <= NOW()"
            );

        } else {

            where.push(
                "b.status = 'confirmed'",
                "s.start_time > NOW()"
            );
        }

        const whereSql = where.join(" AND ");

        const orderSql = tab === "upcoming"
            ? "s.start_time ASC"
            : "s.start_time DESC";

        const joins = `
            FROM bookings b
            INNER JOIN shows s ON s.id = b.show_id
            INNER JOIN movies m ON m.id = s.movie_id
            INNER JOIN theatres t ON t.id = s.theatre_id
            INNER JOIN screens sc ON sc.id = s.screen_id
        `;

        const [[countRow]] = await pool.query(
            `SELECT COUNT(*) AS total
             ${joins}
             WHERE ${whereSql}`,
            params
        );

     const [rows] = await pool.query(
    `SELECT
        b.id,
        b.status,
        b.total_amount,

        DATE_FORMAT(b.created_at, '%Y-%m-%d %H:%i:%s') AS booked_at,
        DATE_FORMAT(s.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,

        m.title AS movie_title,
        m.poster_url AS movie_poster,

        -- Theatre details
        t.name AS theatre_name,
        t.phone AS theatre_phone,
        t.address AS theatre_address,
        t.city AS theatre_city,
        t.state AS theatre_state,
        t.pincode AS theatre_pincode,
        t.latitude AS theatre_latitude,
        t.longitude AS theatre_longitude,

        sc.name AS screen_name

    ${joins}
    WHERE ${whereSql}
    ORDER BY ${orderSql}, b.id DESC
    LIMIT ${Math.max(0, Number(limit) || 10)}
    OFFSET ${Math.max(0, Number(offset) || 0)}`,
    params
);

        const total = Number(countRow.total);

        if (rows.length === 0) {
            return { rows: [], total };
        }

        // Get seats of all these bookings in ONE query.
        const [seatRows] = await pool.query(
            `SELECT bs.booking_id, st.seat_label, st.seat_type
             FROM booking_seats bs
             INNER JOIN seats st ON st.id = bs.seat_id
             WHERE bs.booking_id IN (?)
             ORDER BY st.seat_row, st.seat_number`,
            [rows.map((r) => r.id)]
        );

        const seatsByBooking = new Map();

        seatRows.forEach((seat) => {

            if (!seatsByBooking.has(seat.booking_id)) {
                seatsByBooking.set(seat.booking_id, []);
            }

            seatsByBooking.get(seat.booking_id).push({
                seat_label: seat.seat_label,
                seat_type: seat.seat_type
            });
        });

        return {
            rows: rows.map((r) => ({
                ...r,
                total_amount: Number(r.total_amount),
                seats: seatsByBooking.get(r.id) || []
            })),
            total
        };
    },


    // Show ID and seat IDs of a booking.
    // Redis lock information lives in Redis, not in this table.
    async getLockInfo(bookingId) {

        const [rows] = await pool.execute(
            `SELECT b.show_id, bs.seat_id
             FROM bookings b
             INNER JOIN booking_seats bs
                ON bs.booking_id = b.id
             WHERE b.id = ?`,
            [bookingId]
        );

        return rows;
    }

};

export default bookingRepository;
