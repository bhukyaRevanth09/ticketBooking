

import bookingRepository from "../respositories/bookingRepository.js";

let timer = null;

export const startBookingCleanup = (intervalMs = 60 * 1000) => {

    if (timer) return;   // already running

    const run = async () => {
        try {
            const released = await bookingRepository.expireStalePending();

            if (released > 0) {

            }
        } catch (error) {
            console.error("Booking cleanup failed:", error.message);
        }
    };

    run();

    timer = setInterval(run, intervalMs);

    // do not keep the process alive just for this timer
    if (typeof timer.unref === "function") timer.unref();
};