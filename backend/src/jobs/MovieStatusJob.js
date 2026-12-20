import cron from "node-cron";
import pool from "../config/db.js"; // adjust to your path

/* ------------------------------------------------------------------ */
/*  1. upcoming -> released, on the release date                       */
/* ------------------------------------------------------------------ */
export const syncMovieStatuses = async () => {

    const [result] = await pool.execute(
        `UPDATE movies
         SET status = 'released'
         WHERE status = 'upcoming'
           AND release_date <= CURDATE()`
    );

    if (result.affectedRows) {

    }
};


/* ------------------------------------------------------------------ */
/*  2. released -> inactive (archived), when the run period is over    */
/*     Only movies with run_days set. NULL = runs until stopped.       */
/* ------------------------------------------------------------------ */
export const archiveOldMovies = async () => {

    const [result] = await pool.execute(
        `UPDATE movies m
         SET m.status = 'inactive',
             m.status_reason = 'Auto-archived: run period ended',
             m.status_changed_at = NOW()
         WHERE m.status = 'released'
           AND m.run_days IS NOT NULL
           AND DATE_ADD(m.release_date, INTERVAL m.run_days DAY) <= CURDATE()
           AND NOT EXISTS (
                SELECT 1 FROM shows s
                WHERE s.movie_id = m.id
                  AND s.status IN ('scheduled', 'running')
                  AND s.end_time > NOW()
           )`
    );

    if (result.affectedRows) {

    }
};


/* ------------------------------------------------------------------ */
/*  Start both schedules (call this ONCE from server.js)               */
/* ------------------------------------------------------------------ */
export const SetMovieStatusJob = () => {

    // run once at startup so nothing stays stale after a restart
    syncMovieStatuses().catch((err) =>
        console.error("Movie status sync failed:", err)
    );

    archiveOldMovies().catch((err) =>
        console.error("Movie archive failed:", err)
    );

    // every minute: release movies whose date has arrived
    cron.schedule("* * * * *", async () => {
        try {
            await syncMovieStatuses();
        } catch (err) {
            console.error("Movie status sync failed:", err);
        }
    });

    // every day at 2:00 AM: archive movies whose run period is over
    cron.schedule("0 2 * * *", async () => {
        try {
            await archiveOldMovies();
        } catch (err) {
            console.error("Movie archive failed:", err);
        }
    });
};