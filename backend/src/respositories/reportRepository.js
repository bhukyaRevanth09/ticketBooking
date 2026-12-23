import pool from "../config/db.js";

// First day of this month, and first day of next month (by DB clock)
const MONTH_START = `DATE_FORMAT(CURDATE(), '%Y-%m-01')`;
const NEXT_MONTH = `DATE_FORMAT(CURDATE() + INTERVAL 1 MONTH, '%Y-%m-01')`;
const THIS_MONTH = `b.created_at >= ${MONTH_START} AND b.created_at < ${NEXT_MONTH}`;

// One row per booking, so joining seats never doubles the amount
const BOOKINGS = `
    (SELECT bk.id, bk.show_id, bk.status, bk.total_amount, bk.created_at,
            (SELECT COUNT(*) FROM booking_seats bs WHERE bs.booking_id = bk.id) AS seat_count
     FROM bookings bk) b`;

const STATS = (condition = "1 = 1") => `
    COALESCE(SUM(b.status = 'confirmed' AND ${condition}), 0) AS bookings,
    COALESCE(SUM(IF(b.status = 'confirmed' AND ${condition}, b.seat_count, 0)), 0) AS seats_sold,
    COALESCE(SUM(IF(b.status = 'confirmed' AND ${condition}, b.total_amount, 0)), 0) AS revenue`;

// Analytics helpers
const query = async (sql) => (await pool.query(sql))[0];

const trend = (format, since) =>
    query(`SELECT DATE_FORMAT(created_at, '${format}') AS label, COUNT(*) AS total
           FROM bookings ${since ? `WHERE created_at >= CURDATE() - INTERVAL ${since}` : ""}
           GROUP BY label ORDER BY label`);

const top = (name, groupBy) =>
    query(`SELECT ${name} AS label, COUNT(*) AS total
           FROM bookings b
           INNER JOIN shows s ON s.id = b.show_id
           INNER JOIN movies m ON m.id = s.movie_id
           INNER JOIN theatres t ON t.id = s.theatre_id
           WHERE b.status = 'confirmed'
           GROUP BY ${groupBy} ORDER BY total DESC LIMIT 10`);

const reportRepository = {

    async findManagerTheatreId(userId) {
        const [rows] = await pool.execute(
            `SELECT theatre_id FROM theatre_managers WHERE user_id = ? LIMIT 1`,
            [userId]
        );
        return rows[0]?.theatre_id ?? null;
    },

    // theatreId = null means all theatres
    async getSummary(theatreId) {
        const where = theatreId ? "WHERE s.theatre_id = ?" : "";
        const params = theatreId ? [theatreId] : [];
        const from = `FROM ${BOOKINGS} INNER JOIN shows s ON s.id = b.show_id ${where}`;

        const [[overall]] = await pool.query(
            `SELECT ${STATS()},
                    COALESCE(SUM(b.status = 'pending'), 0) AS pending,
                    COALESCE(SUM(b.status IN ('cancelled','expired')), 0) AS cancelled
             ${from}`,
            params
        );
        const [[month]] = await pool.query(`SELECT ${STATS(THIS_MONTH)} ${from}`, params);

        return { overall, month };
    },

    // Every theatre with its manager, this month and overall
    async getTheatres() {
        const [rows] = await pool.query(
            `SELECT t.id AS theatre_id, t.name AS theatre_name, t.city,
                    (SELECT GROUP_CONCAT(u.name SEPARATOR ', ')
                     FROM theatre_managers tm
                     INNER JOIN users u ON u.id = tm.user_id
                     WHERE tm.theatre_id = t.id) AS manager_name,
                    ${STATS()},
                    COALESCE(SUM(IF(b.status = 'confirmed' AND ${THIS_MONTH}, 1, 0)), 0) AS month_bookings,
                    COALESCE(SUM(IF(b.status = 'confirmed' AND ${THIS_MONTH}, b.total_amount, 0)), 0) AS month_revenue
             FROM theatres t
             LEFT JOIN shows s ON s.theatre_id = t.id
             LEFT JOIN ${BOOKINGS} ON b.show_id = s.id
             WHERE t.deleted_at IS NULL
             GROUP BY t.id, t.name, t.city
             ORDER BY revenue DESC, t.name ASC`
        );
        return rows;
    },

    // Every show, including shows with zero bookings
    async getShows({ theatreId, period, limit, offset }) {
        const where = ["1 = 1"];
        const params = [];

        if (theatreId) {
            where.push("s.theatre_id = ?");
            params.push(theatreId);
        }
        if (period === "month") {
            where.push(`s.start_time >= ${MONTH_START} AND s.start_time < ${NEXT_MONTH}`);
        }
        if (period === "today") {
            where.push("s.start_time >= CURDATE() AND s.start_time < CURDATE() + INTERVAL 1 DAY");
        }
        if (period === "tomorrow") {
            where.push("s.start_time >= CURDATE() + INTERVAL 1 DAY AND s.start_time < CURDATE() + INTERVAL 2 DAY");
        }
        const whereSql = where.join(" AND ");

        const [[count]] = await pool.query(
            `SELECT COUNT(*) AS total FROM shows s WHERE ${whereSql}`,
            params
        );

        const [rows] = await pool.query(
            `SELECT s.id AS show_id, m.title AS movie_title,
                    t.name AS theatre_name, sc.name AS screen_name,
                    DATE_FORMAT(s.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
                    s.status, s.booking_status,
                    (SELECT COUNT(*) FROM seats se
                     WHERE se.screen_id = s.screen_id AND se.status = 'active') AS total_seats,
                    ${STATS()},
                    COALESCE(SUM(b.status = 'pending'), 0) AS pending
             FROM shows s
             INNER JOIN movies m ON m.id = s.movie_id
             INNER JOIN theatres t ON t.id = s.theatre_id
             INNER JOIN screens sc ON sc.id = s.screen_id
             LEFT JOIN ${BOOKINGS} ON b.show_id = s.id
             WHERE ${whereSql}
             GROUP BY s.id, m.title, t.name, sc.name
             ORDER BY s.start_time DESC, s.id DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return { rows, total: Number(count.total) };
    },

    async findTheatreShow(showId, theatreId) {
        const [rows] = await pool.execute(
            `SELECT id FROM shows WHERE id = ? AND theatre_id = ?`,
            [showId, theatreId]
        );
        return rows[0] || null;
    },

    async getShowBookings(showId) {
        const [rows] = await pool.execute(
            `SELECT b.id AS booking_id, u.name AS customer_name, u.email AS customer_email,
                    b.status, b.total_amount,
                    DATE_FORMAT(b.created_at, '%d %b, %h:%i %p') AS booked_at,
                    (SELECT GROUP_CONCAT(se.seat_label ORDER BY se.seat_row, se.seat_number SEPARATOR ', ')
                     FROM booking_seats bs
                     INNER JOIN seats se ON se.id = bs.seat_id
                     WHERE bs.booking_id = b.id) AS seats
             FROM bookings b
             INNER JOIN users u ON u.id = b.user_id
             WHERE b.show_id = ?
             ORDER BY b.created_at DESC`,
            [showId]
        );
        return rows;
    },

    async getAnalytics() {
        const [status, daily, weekly, monthly, yearly, theatre, movie, show, [totals]] =
            await Promise.all([
                query("SELECT LOWER(status) AS label, COUNT(*) AS total FROM bookings GROUP BY label"),
                trend("%Y-%m-%d", "29 DAY"),
                trend("%x-W%v", "11 WEEK"),
                trend("%Y-%m", "11 MONTH"),
                trend("%Y"),
                top("t.name", "t.id, t.name"),
                top("m.title", "m.id, m.title"),
                top("CONCAT(m.title, ' - ', DATE_FORMAT(s.start_time, '%d %b %h:%i %p'))",
                    "s.id, m.title, s.start_time"),
                query(`SELECT
                        (SELECT DATEDIFF(CURDATE(), MIN(created_at)) + 1 FROM bookings) AS days,
                        (SELECT COUNT(*) FROM booking_seats bs
                         INNER JOIN bookings b ON b.id = bs.booking_id
                         WHERE b.status = 'confirmed') AS tickets`),
            ]);

        return {
            status,
            trends: { daily, weekly, monthly, yearly },
            top: { theatre, movie, show },
            totals,
        };
    },
};

export default reportRepository;