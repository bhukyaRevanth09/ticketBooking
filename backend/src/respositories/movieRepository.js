import pool from "../config/db.js";

const EDITABLE_COLUMNS = [
    "title", "description", "duration", "language", "genre",
    "release_date", "certificate", "poster_url", "banner_url", "trailer_url",
];

class movieRepository {

    // Create movie
async createMovie(data) {

    const {
        title,
        description,
        duration,
        language,
        genre,
        releaseDate,
        certificate,
        posterUrl,
        bannerUrl,
        trailerUrl,
        status,
        createdBy
    } = data;



    const [result] = await pool.execute(
        `
        INSERT INTO movies (
            title,
            description,
            duration,
            language,
            genre,
            release_date,
            certificate,
            poster_url,
            banner_url,
            trailer_url,
            status,
            created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
            title,
            description ?? null,
            duration ?? null,
            language,
            genre ?? null,
            releaseDate ?? null,
            certificate ?? null,
            posterUrl ?? null,
            bannerUrl ?? null,
            trailerUrl ?? null,
            status ?? "upcoming",
            createdBy ?? null
        ]
    );

    return result.insertId;
}
    // Find movie by ID

// Find movie by ID, including the count of currently bookable shows
async findMovieById(movieId) {
    const [rows] = await pool.execute(
        `
        SELECT
            m.id,
            m.title,
            m.description,
            m.duration,
            m.language,
            m.genre,
            m.release_date,
            m.run_days,
            m.certificate,
            m.poster_url,
            m.banner_url,
            m.trailer_url,
            m.status,
            m.created_by,
            m.created_at,
            m.updated_at,

            (
                SELECT COUNT(*)
                FROM shows s
                INNER JOIN theatres t
                    ON t.id = s.theatre_id
                WHERE s.movie_id = m.id
                    AND s.status = 'scheduled'
                    AND s.booking_status = 'open'
                    AND s.end_time > NOW()
                    AND s.start_time < DATE_ADD(CURDATE(), INTERVAL 7 DAY)
                    AND t.status = 'active'
                    AND t.deleted_at IS NULL
            ) AS open_show_count

        FROM movies m
        WHERE m.id = ?
        LIMIT 1
        `,
        [movieId]
    );



    return rows[0] || null;
}



   
  // Get all movies
async getAllMovies() {

    const [rows] = await pool.execute(
        `
        SELECT
            id,
            title,
            description,
            duration,
            language,
            genre,
            release_date,
            certificate,
            poster_url,
            banner_url,
            trailer_url,
            status,
            created_by,
            created_at,
            updated_at
        FROM movies
        ORDER BY created_at DESC
        `
    );

    return rows;
}


// Update movie
async updateMovie(movieId, data) {

    const entries = Object.entries(data).filter(([key]) =>
        EDITABLE_COLUMNS.includes(key)
    );

    if (entries.length === 0) return false;

    const fields = entries.map(([key]) => `${key} = ?`);
    const values = entries.map(([, value]) => value);

    values.push(movieId);

    const [result] = await pool.execute(
        `UPDATE movies SET ${fields.join(", ")} WHERE id = ?`,
        values
    );

    return result.affectedRows > 0;
}

//  update all movie status 
async changeMovieStatus(movieId, { action, release_date, reason }) {

    const movie = await movieRepository.getMovieById(movieId);
    if (!movie) throw new AppError("Movie not found.", 404, "MOVIE_NOT_FOUND");

    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        if (action === "schedule") {

            // release_date must be YYYY-MM-DD and not in the past
            if (!/^\d{4}-\d{2}-\d{2}$/.test(release_date || "")) {
                throw new AppError("A valid release date is required.", 400, "INVALID_DATE");
            }

            const [[check]] = await conn.execute(
                "SELECT (? < CURDATE()) AS is_past", [release_date]
            );
            if (check.is_past) {
                throw new AppError("Release date cannot be in the past.", 400, "DATE_IN_PAST");
            }

            // shows can't be planned before the new release date
            const [[clash]] = await conn.execute(
                `SELECT COUNT(*) AS total FROM shows
                 WHERE movie_id = ?
                   AND status IN ('scheduled', 'running')
                   AND DATE(start_time) < ?`,
                [movieId, release_date]
            );
            if (clash.total > 0) {
                throw new AppError(
                    "This movie has shows before that date. Cancel or move them first.",
                    409,
                    "SHOWS_BEFORE_RELEASE"
                );
            }

            await conn.execute(
                `UPDATE movies
                 SET release_date = ?,
                     status = IF(? <= CURDATE(), 'released', 'upcoming'),
                     status_reason = NULL,
                     status_changed_at = NOW()
                 WHERE id = ?`,
                [release_date, release_date, movieId]
            );

        } else if (action === "release_now") {

            await conn.execute(
                `UPDATE movies
                 SET release_date = IF(release_date > CURDATE(), CURDATE(), release_date),
                     status = 'released',
                     status_reason = NULL,
                     status_changed_at = NOW()
                 WHERE id = ?`,
                [movieId]
            );

        } else if (action === "stop") {

            if (!reason?.trim()) {
                throw new AppError("A reason is required to stop a movie.", 400, "REASON_REQUIRED");
            }

            await conn.execute(
                `UPDATE movies
                 SET status = 'inactive',
                     status_reason = ?,
                     status_changed_at = NOW()
                 WHERE id = ?`,
                [reason.trim().slice(0, 255), movieId]
            );

            await conn.execute(
                `UPDATE shows
                 SET status = 'cancelled'
                 WHERE movie_id = ?
                   AND status IN ('scheduled', 'running')
                   AND end_time > NOW()`,
                [movieId]
            );

        } else {
            throw new AppError("Unknown action.", 400, "INVALID_ACTION");
        }

        await conn.commit();

    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }

    return movieRepository.getMovieById(movieId);
}

    // Delete movie
async deleteMovie(movieId) {

        const [result] = await pool.execute(
            `
            DELETE FROM movies
            WHERE id = ?
            `,
            [movieId]
        );

        return result.affectedRows > 0;
    }



    // Check duplicate movie
    async findMovieByTitle(title) {

        const [rows] = await pool.execute(
            `
            SELECT id, title
            FROM movies
            WHERE LOWER(title) = LOWER(?)
            LIMIT 1
            `,
            [title]
        );

        return rows[0] || null;
    }

}

export default new movieRepository();