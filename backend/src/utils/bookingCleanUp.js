// backend/utils/bookingCleanup.js
// Releases seats of bookings that were abandoned during payment
// (browser closed, internet lost, user just left). Runs every minute.
//
// What it frees: booking_seats rows deleted, booking marked 'expired',
// unpaid payment rows marked 'failed'. The Redis locks expire on their own (5 minutes).
//
// Start it ONCE when the server starts:
//     import { startBookingCleanup } from "./utils/bookingCleanup.js";
//     startBookingCleanup();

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