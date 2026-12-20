import pool from '../config/db.js'

class DashboardRepository {

    async getDashboardStats() {

        const [rows] = await pool.execute(`
            SELECT
                (SELECT COUNT(*) FROM users) AS totalUsers,
                (SELECT COUNT(*) FROM theatres) AS totalTheatres,
                (SELECT COUNT(*) FROM movies) AS totalMovies
        `);

        return rows[0];
    }
}

export default new DashboardRepository();