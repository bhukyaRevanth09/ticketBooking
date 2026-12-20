
import cron from "node-cron";
import pool from "../config/db.js";

export const syncShowStatuses = async () => {

    // 1. Finished shows -> completed + close bookings
    const [completed] = await pool.execute(
        `UPDATE shows
         SET
            status = 'completed',
            booking_status = 'closed'
         WHERE status IN ('scheduled', 'running')
           AND end_time <= NOW()`
    );

    // 2. Started but not finished -> running + close bookings
    const [running] = await pool.execute(
        `UPDATE shows
         SET
            status = 'running',
            booking_status = 'closed'
         WHERE status = 'scheduled'
           AND start_time <= NOW()
           AND end_time > NOW()`
    );

    // 3. Repair previously completed/running shows
    // whose booking_status is still open
    const [closedBookings] = await pool.execute(
        `UPDATE shows
         SET booking_status = 'closed'
         WHERE status IN ('running', 'completed', 'cancelled')
           AND booking_status = 'open'`
    );

 
};

export const SetShowStatusJob = () => {

    // Run immediately when server starts
    syncShowStatuses().catch((err) =>
        console.error("[SHOW STATUS] Startup sync failed:", err)
    );

    // Run every minute
    cron.schedule("* * * * *", async () => {
        try {
            await syncShowStatuses();
        } catch (err) {
            console.error("[SHOW STATUS] Cron sync failed:", err);
        }
    });
};
