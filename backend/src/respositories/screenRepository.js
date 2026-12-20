
import pool from "../config/db.js";
import AppError from "../errors/AppError.js";


class ScreenRepository {

    // CREATE SCREEN
    async createScreen({
        theatreId,
        name,
        screen_type,
        projection_format,
        projection_technology,
        sound_system,
        total_seats
    }) {

        const [result] = await pool.execute(
            `
            INSERT INTO screens
            (
                theatre_id,
                name,
                screen_type,
                projection_format,
                projection_technology,
                sound_system,
                total_seats
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            `,
            [
                theatreId,
                name,
                screen_type,
                projection_format,
                projection_technology,
                sound_system,
                total_seats
            ]
        );

        return {
            id: result.insertId,
            theatreId,
            name,
            screen_type,
            projection_format,
            projection_technology,
            sound_system,
            total_seats
        };
    }


    // FIND SCREEN BY NAME
    async findScreenByName(theatreId, name) {

        const [rows] = await pool.execute(
            `
            SELECT id
            FROM screens
            WHERE theatre_id = ?
              AND LOWER(name) = LOWER(?)
            LIMIT 1
            `,
            [theatreId, name.trim()]
        );

        return rows[0] || null;
    }


    // GET SCREEN BY ID
    async getScreenById(screenId) {

        const [rows] = await pool.execute(
            `
            SELECT
                id,
                theatre_id,
                name,
                screen_type,
                projection_format,
                projection_technology,
                sound_system,
                total_seats,
                status,
                created_at,
                updated_at
            FROM screens
            WHERE id = ?
            LIMIT 1
            `,
            [screenId]
        );

        return rows[0] || null;
    }


    // GET ALL SCREENS OF A THEATRE
    async findScreensByTheatreId(theatreId) {

        const [rows] = await pool.execute(
            `
            SELECT
                id,
                theatre_id,
                name,
                screen_type,
                projection_format,
                projection_technology,
                sound_system,
                total_seats,
                status,
                created_at,
                updated_at
            FROM screens
            WHERE theatre_id = ?
            ORDER BY created_at DESC
            `,
            [theatreId]
        );

        return rows;
    }


    // GET SCREEN BY ID INSIDE A THEATRE
    async findScreenById(theatreId, screenId) {

        const [rows] = await pool.execute(
            `
            SELECT
                id,
                theatre_id,
                name,
                screen_type,
                projection_format,
                projection_technology,
                sound_system,
                total_seats,
                status,
                created_at,
                updated_at
            FROM screens
            WHERE id = ?
              AND theatre_id = ?
            LIMIT 1
            `,
            [screenId, theatreId]
        );

        return rows[0] || null;
    }


    // COUNT SEATS BY SCREEN ID
    async countSeatsByScreenId(screenId) {

        const [rows] = await pool.execute(
            `
            SELECT COUNT(*) AS seat_count
            FROM seats
            WHERE screen_id = ?
            `,
            [screenId]
        );

        return Number(rows[0].seat_count);
    }


    // UPDATE SCREEN AND REDUCE SEATS
    async updateScreenAndReduceSeats(
        theatreId,
        screenId,
        data
    ) {

        const connection = await pool.getConnection();

        try {

            await connection.beginTransaction();

            // Lock screen while changing capacity.
            const [screenRows] = await connection.execute(
                `
                SELECT id, total_seats
                FROM screens
                WHERE id = ?
                  AND theatre_id = ?
                  AND status = 'active'
                FOR UPDATE
                `,
                [screenId, theatreId]
            );

            if (screenRows.length === 0) {
                throw new AppError(
                    "Screen not found or inactive",
                    404,
                    "SCREEN_NOT_FOUND"
                );
            }

            const currentCapacity = Number(
                screenRows[0].total_seats
            );

            const newCapacity = Number(data.total_seats);

            // Count currently configured seats.
            const [countRows] = await connection.execute(
                `
                SELECT COUNT(*) AS seat_count
                FROM seats
                WHERE screen_id = ?
                `,
                [screenId]
            );

            const existingSeatCount = Number(
                countRows[0].seat_count
            );

            // Reduce seats if new capacity is smaller.
            if (newCapacity < existingSeatCount) {

                const removeCount =
                    existingSeatCount - newCapacity;

                // Select seats eligible for removal.
                const [candidates] = await connection.execute(
                    `
                    SELECT id
                    FROM seats
                    WHERE screen_id = ?
                      AND status = 'active'
                    ORDER BY
                        seat_row DESC,
                        seat_number DESC,
                        id DESC
                    LIMIT ?
                    FOR UPDATE
                    `,
                    [screenId, removeCount]
                );

                if (candidates.length < removeCount) {
                    throw new AppError(
                        `Cannot reduce capacity to ${newCapacity}. Need to remove ${removeCount} seats, but only ${candidates.length} seats are eligible for removal.`,
                        409,
                        "INSUFFICIENT_REMOVABLE_SEATS"
                    );
                }

                const seatIds = candidates.map(
                    seat => seat.id
                );

                const placeholders = seatIds
                    .map(() => "?")
                    .join(", ");

                await connection.execute(
                    `
                    DELETE FROM seats
                    WHERE screen_id = ?
                      AND id IN (${placeholders})
                    `,
                    [screenId, ...seatIds]
                );
            }


            // Update screen details.
            await connection.execute(
                `
                UPDATE screens
                SET
                    name = ?,
                    screen_type = ?,
                    projection_format = ?,
                    projection_technology = ?,
                    sound_system = ?,
                    total_seats = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                  AND theatre_id = ?
                  AND status = 'active'
                `,
                [
                    data.name,
                    data.screen_type,
                    data.projection_format,
                    data.projection_technology,
                    data.sound_system,
                    newCapacity,
                    screenId,
                    theatreId
                ]
            );

            await connection.commit();

            return {
                previousCapacity: currentCapacity,
                totalSeats: newCapacity
            };

        } catch (error) {

            await connection.rollback();
            throw error;

        } finally {

            connection.release();
        }
    }


    // UPDATE SCREEN
    async updateScreen(
        theatreId,
        screenId,
        {
            name,
            screen_type,
            projection_format,
            projection_technology,
            sound_system,
            total_seats
        }
    ) {

        const [result] = await pool.execute(
            `
            UPDATE screens
            SET
                name = ?,
                screen_type = ?,
                projection_format = ?,
                projection_technology = ?,
                sound_system = ?,
                total_seats = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND theatre_id = ?
              AND status = 'active'
            `,
            [
                name,
                screen_type,
                projection_format,
                projection_technology,
                sound_system,
                total_seats,
                screenId,
                theatreId
            ]
        );

        if (result.affectedRows === 0) {
            throw new AppError(
                "Screen could not be updated. It may not exist, belong to this theatre, or be active.",
                404,
                "SCREEN_UPDATE_FAILED"
            );
        }

        return result.affectedRows;
    }


    // UPDATE SCREEN STATUS
    async updateScreenStatus(
        theatreId,
        screenId,
        status
    ) {

        const [result] = await pool.execute(
            `
            UPDATE screens
            SET
                status = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND theatre_id = ?
            `,
            [
                status,
                screenId,
                theatreId
            ]
        );

        return result.affectedRows;
    }




}


export default new ScreenRepository();
