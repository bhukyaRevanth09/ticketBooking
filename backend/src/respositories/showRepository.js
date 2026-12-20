import pool from "../config/db.js";


const THEATRE_TIME_ZONE = "Asia/Kolkata";
const wallClockNow = () =>
    new Date().toLocaleString("sv-SE", { timeZone: THEATRE_TIME_ZONE });

const PAST_DAYS_SHOWN = 1;
// "2026-12-20" -> ["2026-12-20 00:00:00", "2026-12-21 00:00:00"]
const dayRange = (date) => {
    const [y, m, d] = date.split("-").map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1));

    return [`${date} 00:00:00`, `${next.toISOString().slice(0, 10)} 00:00:00`];
};

const startOfDayPlus = (days) => {
    const [y, m, d] = wallClockNow().slice(0, 10).split("-").map(Number);
    const target = new Date(Date.UTC(y, m - 1, d + days));
    return `${target.toISOString().slice(0, 10)} 00:00:00`;
};

// booking = can still be booked, running = in progress now, completed = finished
const showPhase = (status, start, end, now) => {
    if (status === "completed") return "completed";
    if (status === "running") return end <= now ? "completed" : "running";
    if (end <= now) return "completed";
    if (start <= now) return "running";
    return "booking";
};

// Dates are returned as plain "YYYY-MM-DD HH:MM:SS" text, so the browser never
// shifts them by a timezone.
const SHOW_STATUS_SQL = `
    CASE
        WHEN s.status = 'cancelled' THEN 'cancelled'
        WHEN NOW() >= s.end_time    THEN 'completed'
        WHEN NOW() >= s.start_time  THEN 'running'
        ELSE 'scheduled'
    END
`;

const SHOW_COLUMNS = `
    s.id,
    s.movie_id,
    s.theatre_id,
    s.screen_id,
    s.language,
    s.booking_status,
    DATE_FORMAT(s.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
    DATE_FORMAT(s.end_time, '%Y-%m-%d %H:%i:%s') AS end_time,
    ${SHOW_STATUS_SQL} AS status,
    s.created_at,
    s.updated_at,
    m.title AS movie_title,
    t.name AS theatre_name,
    sc.name AS screen_name
`;

const SHOW_JOINS = `
    FROM shows s
    INNER JOIN movies m ON m.id = s.movie_id
    INNER JOIN theatres t ON t.id = s.theatre_id
    INNER JOIN screens sc ON sc.id = s.screen_id
`;

class ShowRepository {

    // Seat categories of a screen, counted from the real seats table
    async getSeatCategoryCounts(screenId) {

        const [rows] = await pool.execute(
            `SELECT seat_type, COUNT(*) AS total_seats
             FROM seats
             WHERE screen_id = ?
             GROUP BY seat_type`,
            [screenId]
        );

        return rows.map((row) => ({
            seat_type: row.seat_type,
            total_seats: Number(row.total_seats)
        }));
    }


    // Show + category prices saved together. Either both are saved or nothing is.
    // booking_status is not inserted here: the DB default is 'closed',
    // so every new show starts closed until a manager / admin opens it.
    async createShowWithPrices(data, categoryPrices) {

        const { movieId, theatreId, screenId, language, startTime, endTime, status } = data;

        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            // One show at a time per screen: lock the screen row, then re-check the clash
            await connection.execute(
                `SELECT id FROM screens WHERE id = ? FOR UPDATE`,
                [screenId]
            );

            const [clash] = await connection.execute(
                `SELECT id FROM shows
                 WHERE screen_id = ?
                   AND status <> 'cancelled'
                   AND start_time < ?
                   AND end_time > ?
                 LIMIT 1`,
                [screenId, endTime, startTime]
            );

            if (clash.length > 0) {
                await connection.rollback();
                return { conflict: true };
            }

            const [result] = await connection.execute(
                `INSERT INTO shows
                 (movie_id, theatre_id, screen_id, start_time, end_time, status, language)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [movieId, theatreId, screenId, startTime, endTime, status, language]
            );

            const showId = result.insertId;

            // query (not execute) so one INSERT can take many rows
            await connection.query(
                `INSERT INTO show_category_prices (show_id, seat_type, price) VALUES ?`,
                [categoryPrices.map((c) => [showId, c.seat_type, c.price])]
            );

            await connection.commit();

            return { showId };

        } catch (error) {
            await connection.rollback();
            throw error;

        } finally {
            connection.release();
        }
    }


    // Update show + category prices together, in ONE transaction
    async updateShowWithPrices(showId, data, categoryPrices) {

        const { movieId, theatreId, screenId, language, startTime, endTime, status } = data;

        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            // One change at a time per screen: lock it, then re-check the clash
            await connection.execute(
                `SELECT id FROM screens WHERE id = ? FOR UPDATE`,
                [screenId]
            );

            const [clash] = await connection.execute(
                `SELECT id FROM shows
                 WHERE screen_id = ?
                   AND id <> ?
                   AND status <> 'cancelled'
                   AND start_time < ?
                   AND end_time > ?
                 LIMIT 1`,
                [screenId, showId, endTime, startTime]
            );

            if (clash.length > 0) {
                await connection.rollback();
                return { conflict: true };
            }

            await connection.execute(
                `UPDATE shows
                 SET movie_id = ?, theatre_id = ?, screen_id = ?, language = ?,
                     start_time = ?, end_time = ?, status = ?
                 WHERE id = ?`,
                [movieId, theatreId, screenId, language, startTime, endTime, status, showId]
            );

            // insert new / change existing prices
            await connection.query(
                `INSERT INTO show_category_prices (show_id, seat_type, price)
                 VALUES ?
                 ON DUPLICATE KEY UPDATE price = VALUES(price)`,
                [categoryPrices.map((c) => [showId, c.seat_type, c.price])]
            );

            // drop prices of categories the screen no longer has
            await connection.query(
                `DELETE FROM show_category_prices
                 WHERE show_id = ? AND seat_type NOT IN (?)`,
                [showId, categoryPrices.map((c) => c.seat_type)]
            );

            await connection.commit();

            return { updated: true };

        } catch (error) {
            await connection.rollback();
            throw error;

        } finally {
            connection.release();
        }
    }


    // Prices of ONE show
    async getCategoryPrices(showId) {

        const [rows] = await pool.execute(
            `SELECT seat_type, price
             FROM show_category_prices
             WHERE show_id = ?
             ORDER BY FIELD(seat_type, 'regular', 'premium', 'recliner')`,
            [showId]
        );

        return rows.map((r) => ({ seat_type: r.seat_type, price: Number(r.price) }));
    }


    // Prices of MANY shows in one query
    async getCategoryPricesForShows(showIds) {

        if (!showIds.length) return [];

        const [rows] = await pool.query(
            `SELECT show_id, seat_type, price
             FROM show_category_prices
             WHERE show_id IN (?)
             ORDER BY FIELD(seat_type, 'regular', 'premium', 'recliner')`,
            [showIds]
        );

        return rows;
    }


    // Adds `category_prices: [{ seat_type, price }]` to every show
    async attachCategoryPrices(shows) {

        if (!shows.length) return shows;

        const rows = await this.getCategoryPricesForShows(shows.map((s) => s.id));

        const byShow = new Map();
        rows.forEach((r) => {
            if (!byShow.has(r.show_id)) byShow.set(r.show_id, []);
            byShow.get(r.show_id).push({ seat_type: r.seat_type, price: Number(r.price) });
        });

        return shows.map((s) => ({ ...s, category_prices: byShow.get(s.id) || [] }));
    }


    // Get show by ID (with its category prices)
    async getShowById(showId) {

        const [rows] = await pool.execute(
            `SELECT ${SHOW_COLUMNS} ${SHOW_JOINS} WHERE s.id = ?`,
            [showId]
        );

        if (!rows[0]) return null;

        const [show] = await this.attachCategoryPrices([rows[0]]);
        return show;
    }


    // Get all shows of ALL theatres (admin use only)
    async getAllShows() {

        const [rows] = await pool.execute(
            `SELECT ${SHOW_COLUMNS} ${SHOW_JOINS} ORDER BY s.start_time ASC`
        );

        return this.attachCategoryPrices(rows);
    }


    // MANAGER list: every show of one theatre (past, running, upcoming, cancelled) with prices
    async getShowsByTheatre(theatreId) {

        const [rows] = await pool.execute(
            `SELECT ${SHOW_COLUMNS} ${SHOW_JOINS}
             WHERE s.theatre_id = ?
             ORDER BY s.start_time ASC`,
            [theatreId]
        );

        return this.attachCategoryPrices(rows);
    }


    // PUBLIC Book Tickets page: shows of one movie across all active theatres
    // Only shows with OPEN booking are returned.
    async getPublicShowsByMovie(movieId) {

        const [rows] = await pool.execute(
            `SELECT s.id, s.movie_id, s.theatre_id, s.screen_id,
                    s.booking_status,
                    DATE_FORMAT(s.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
                    DATE_FORMAT(s.end_time, '%Y-%m-%d %H:%i:%s') AS end_time,
                    ${SHOW_STATUS_SQL} AS status,
                    t.name          AS theatre_name,
                    t.city          AS theatre_city,
                    t.address       AS theatre_address,
                    sc.name         AS screen_name,
                    sc.screen_type  AS screen_type,
                    sc.sound_system AS sound_system
             FROM shows s
             JOIN movies   m  ON m.id  = s.movie_id
             JOIN theatres t  ON t.id  = s.theatre_id
             JOIN screens  sc ON sc.id = s.screen_id
             WHERE s.movie_id = ?
               AND s.status <> 'cancelled'
               AND s.booking_status = 'open'
               AND s.end_time > NOW()
               AND s.start_time < DATE_ADD(CURDATE(), INTERVAL 8 DAY)
               AND m.status = 'released'
               AND t.status = 'active'
               AND t.deleted_at IS NULL
             ORDER BY t.name ASC, s.start_time ASC`,
            [movieId]
        );

        // adds category_prices: [{ seat_type, price }] to every show
        return this.attachCategoryPrices(rows);
    }


    // PUBLIC theatre page: upcoming + running shows for the next 7 days
    // Only shows with OPEN booking are returned.
    async getPublicShowsByTheatre(theatreId) {

        const [rows] = await pool.execute(
            `SELECT s.id, s.movie_id, s.screen_id,
                    s.booking_status,
                    DATE_FORMAT(s.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
                    DATE_FORMAT(s.end_time, '%Y-%m-%d %H:%i:%s') AS end_time,
                    ${SHOW_STATUS_SQL} AS status,
                    m.title        AS movie_title,
                    m.poster_url   AS movie_poster,
                    m.language     AS movie_language,
                    m.duration     AS movie_duration,
                    m.certificate  AS movie_certificate,
                    sc.name        AS screen_name,
                    sc.screen_type AS screen_type
             FROM shows s
             JOIN movies  m  ON m.id  = s.movie_id
             JOIN screens sc ON sc.id = s.screen_id
             WHERE s.theatre_id = ?
               AND s.status <> 'cancelled'
               AND s.booking_status = 'open'
               AND s.end_time > NOW()
               AND s.start_time < DATE_ADD(CURDATE(), INTERVAL 8 DAY)
               AND m.status = 'released'
             ORDER BY s.start_time ASC`,
            [theatreId]
        );

        return rows;
    }


    // Check overlapping show on same screen
    async findOverlappingShow({
        screenId,
        startTime,
        endTime,
        excludeShowId = null
    }) {

        let query = `
            SELECT id
            FROM shows
            WHERE screen_id = ?
            AND status != 'cancelled'
            AND start_time < ?
            AND end_time > ?
        `;

        const params = [
            screenId,
            endTime,
            startTime
        ];

        if (excludeShowId) {
            query += ` AND id != ?`;
            params.push(excludeShowId);
        }

        const [rows] = await pool.execute(query, params);

        return rows[0] || null;
    }


    // Update show status
    async updateShowStatus(showId, status) {

        await pool.execute(
            `UPDATE shows
             SET status = ?
             WHERE id = ?`,
            [
                status,
                showId
            ]
        );

        return this.getShowById(showId);
    }


    // Open / close booking of ONE show
    async updateBookingStatus(showId, bookingStatus) {

        await pool.execute(
            `UPDATE shows
             SET booking_status = ?
             WHERE id = ?`,
            [bookingStatus, showId]
        );

        return this.getShowById(showId);
    }


    // Open / close booking of MANY shows of one movie (admin).
    // theatreId is optional: pass it to limit the change to one theatre.
    // Returns how many shows were changed.
    async updateBookingStatusByMovie(movieId, bookingStatus, theatreId = null) {

        let query = `
            UPDATE shows
            SET booking_status = ?
            WHERE movie_id = ?`;

        const params = [bookingStatus, movieId];

        // booking can be opened only for upcoming, non-cancelled shows
        if (bookingStatus === "open") {
            query += `
              AND status = 'scheduled'
              AND start_time > NOW()`;
        }

        if (theatreId) {
            query += ` AND theatre_id = ?`;
            params.push(theatreId);
        }

        const [result] = await pool.execute(query, params);

        return result.affectedRows;
    }


    // Delete show
    async deleteShow(showId) {

        const [result] = await pool.execute(
            `DELETE FROM shows
             WHERE id = ?`,
            [showId]
        );

        return result.affectedRows > 0;
    }


    // Theatres which have shows for a movie (only shows with OPEN booking)
    async findTheatresShowingMovie(movieId, days = 7, pastDays = PAST_DAYS_SHOWN) {

        const now = wallClockNow();
        const from = startOfDayPlus(-pastDays);   // 00:00 of the first day to show
        const until = startOfDayPlus(days);

        const [rows] = await pool.execute(
            `SELECT
                t.id            AS theatre_id,
                t.name          AS theatre_name,
                t.address,
                t.city,
                t.state,
                t.pincode,
                t.latitude,
                t.longitude,
                t.status        AS theatre_status,

                s.id            AS show_id,
                s.screen_id,
                sc.name         AS screen_name,
                sc.screen_type,
                sc.projection_format,
                sc.projection_technology,
                sc.sound_system,
                s.language,
                s.booking_status,
                DATE_FORMAT(s.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
                DATE_FORMAT(s.end_time,   '%Y-%m-%d %H:%i:%s') AS end_time,
                s.status        AS show_status

            FROM shows s
            INNER JOIN theatres t ON t.id = s.theatre_id
            INNER JOIN screens sc ON sc.id = s.screen_id

            WHERE s.movie_id = ?
              AND s.status IN ('scheduled', 'running', 'completed')
              AND s.booking_status = 'open'
              AND s.start_time >= ?
              AND s.start_time < ?
              AND t.status = 'active'
              AND t.deleted_at IS NULL

            ORDER BY t.city ASC, t.name ASC, s.start_time ASC`,
            [movieId, from, until]
        );

        if (rows.length === 0) return [];

        // seat category prices of every show, in one query
        const priceRows = await this.getCategoryPricesForShows(rows.map((r) => r.show_id));

        const pricesByShow = new Map();
        priceRows.forEach((p) => {
            if (!pricesByShow.has(p.show_id)) pricesByShow.set(p.show_id, []);
            pricesByShow.get(p.show_id).push({ seat_type: p.seat_type, price: Number(p.price) });
        });

        // group the rows by theatre
        const theatres = new Map();

        rows.forEach((r) => {
            if (!theatres.has(r.theatre_id)) {
                theatres.set(r.theatre_id, {
                    id: r.theatre_id,
                    name: r.theatre_name,
                    address: r.address,
                    city: r.city,
                    state: r.state,
                    pincode: r.pincode,
                    latitude: r.latitude,
                    longitude: r.longitude,
                    status: r.theatre_status,
                    shows: []
                });
            }

            theatres.get(r.theatre_id).shows.push({
                id: r.show_id,
                screen_id: r.screen_id,
                screen_name: r.screen_name,
                screen_type: r.screen_type,
                projection_format: r.projection_format,
                projection_technology: r.projection_technology,
                sound_system: r.sound_system,
                language: r.language,
                booking_status: r.booking_status,
                start_time: r.start_time,
                end_time: r.end_time,
                status: r.show_status,
                phase: showPhase(r.show_status, r.start_time, r.end_time, now),
                category_prices: pricesByShow.get(r.show_id) || []
            });
        });

        return [...theatres.values()];
    }


    // find show price
    async findPricesByShowId(showId) {

        const [rows] = await pool.execute(
            `SELECT seat_type, price
             FROM show_category_prices
             WHERE show_id = ?`,
            [showId]
        );

        return rows;
    }

        // ADMIN list: one day, optional theatre / movie / status / booking / search, paginated
    async findAdminShows({
        date, theatreId, movieId, status, bookingStatus, search, limit, offset
    }) {

        const [from, to] = dayRange(date);

        const where = ["s.start_time >= ?", "s.start_time < ?"];
        const params = [from, to];

        if (theatreId) {
            where.push("s.theatre_id = ?");
            params.push(theatreId);
        }

        if (movieId) {
            where.push("s.movie_id = ?");
            params.push(movieId);
        }

        if (bookingStatus) {
            where.push("s.booking_status = ?");
            params.push(bookingStatus);
        }

        if (status) {
            where.push(`(${SHOW_STATUS_SQL}) = ?`);
            params.push(status);
        }

        if (search) {
            where.push("(m.title LIKE ? OR t.name LIKE ?)");
            params.push(`%${search}%`, `%${search}%`);
        }

        const whereSql = where.join(" AND ");

        const [[countRow]] = await pool.query(
            `SELECT COUNT(*) AS total ${SHOW_JOINS} WHERE ${whereSql}`,
            params
        );

        // limit / offset are already validated integers (see the service)
        const [rows] = await pool.query(
            `SELECT ${SHOW_COLUMNS} ${SHOW_JOINS}
             WHERE ${whereSql}
             ORDER BY s.start_time ASC, s.id ASC
             LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
            params
        );

        return { rows, total: Number(countRow.total) };
    }


    // ADMIN theatre panel: every theatre with its show counts for one day
    async getAdminTheatreSummary({ date, search, limit = 50 }) {

        const [from, to] = dayRange(date);

        const params = [from, to];
        let searchSql = "";

        if (search) {
            searchSql = "AND (t.name LIKE ? OR t.city LIKE ?)";
            params.push(`%${search}%`, `%${search}%`);
        }

        const [theatres] = await pool.query(
            `SELECT t.id, t.name, t.city,
                    COUNT(s.id) AS total_shows,
                    COALESCE(SUM(s.booking_status = 'open'), 0) AS open_shows
             FROM theatres t
             LEFT JOIN shows s
                    ON s.theatre_id = t.id
                   AND s.status <> 'cancelled'
                   AND s.start_time >= ?
                   AND s.start_time < ?
             WHERE t.deleted_at IS NULL
               ${searchSql}
             GROUP BY t.id, t.name, t.city
             ORDER BY (COUNT(s.id) > 0) DESC, t.name ASC
             LIMIT ${Number(limit)}`,
            params
        );

        const [[totals]] = await pool.query(
            `SELECT COUNT(*) AS total_shows,
                    COALESCE(SUM(booking_status = 'open'), 0) AS open_shows
             FROM shows
             WHERE status <> 'cancelled'
               AND start_time >= ?
               AND start_time < ?`,
            [from, to]
        );

        return {
            theatres: theatres.map((t) => ({
                id: t.id,
                name: t.name,
                city: t.city,
                total_shows: Number(t.total_shows),
                open_shows: Number(t.open_shows)
            })),
            totals: {
                total_shows: Number(totals.total_shows),
                open_shows: Number(totals.open_shows)
            }
        };
    }


    // ADMIN movie filter: movies that have shows on a day (optionally in one theatre)
    async getAdminMovieSummary({ date, theatreId }) {

        const [from, to] = dayRange(date);

        const params = [from, to];
        let theatreSql = "";

        if (theatreId) {
            theatreSql = "AND s.theatre_id = ?";
            params.push(theatreId);
        }

        const [rows] = await pool.query(
            `SELECT m.id, m.title,
                    COUNT(s.id) AS total_shows,
                    COALESCE(SUM(s.booking_status = 'open'), 0) AS open_shows
             FROM shows s
             INNER JOIN movies m ON m.id = s.movie_id
             WHERE s.status <> 'cancelled'
               AND s.start_time >= ?
               AND s.start_time < ?
               ${theatreSql}
             GROUP BY m.id, m.title
             ORDER BY m.title ASC`,
            params
        );

        return rows.map((r) => ({
            id: r.id,
            title: r.title,
            total_shows: Number(r.total_shows),
            open_shows: Number(r.open_shows)
        }));
    }


    // ADMIN bulk: open / close booking for a theatre and / or a movie (and optionally one day)
    async updateBookingStatusBulk({ bookingStatus, theatreId, movieId, date }) {

        const where = [];
        const params = [bookingStatus];

        if (theatreId) {
            where.push("theatre_id = ?");
            params.push(theatreId);
        }

        if (movieId) {
            where.push("movie_id = ?");
            params.push(movieId);
        }

        if (date) {
            const [from, to] = dayRange(date);
            where.push("start_time >= ?", "start_time < ?");
            params.push(from, to);
        }

        // booking can be opened only for upcoming, scheduled shows of active movies
        if (bookingStatus === "open") {
            where.push(
                "status = 'scheduled'",
                "start_time > NOW()",
                "movie_id NOT IN (SELECT id FROM movies WHERE status = 'inactive')"
            );
        }

        const [result] = await pool.execute(
            `UPDATE shows
             SET booking_status = ?
             WHERE ${where.join(" AND ")}`,
            params
        );

        return result.affectedRows;
    }

}

export default new ShowRepository();