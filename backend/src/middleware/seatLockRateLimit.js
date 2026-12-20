// middleware/seatLockRateLimit.js
// The lock route is public, so limit it per IP. Otherwise one script could
// keep locking every seat of a show. Uses the same Redis you use for OTP.
//
// If the app is behind a proxy (Nginx, Render, Railway...), add
// app.set("trust proxy", 1) so req.ip is the real client address.

import redisClient from "../config/redis.js";
import AppError from "../errors/AppError.js";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 30; // lock attempts per IP per window

const seatLockRateLimit = async (req, res, next) => {
    try {
        const key = `rate-limit:seat-lock:${req.ip}`;

        const count = await redisClient.incr(key);

        // first request of the window starts the countdown
        if (count === 1) {
            await redisClient.expire(key, WINDOW_SECONDS);
        }

        if (count > MAX_REQUESTS) {
            throw new AppError(
                "Too many seat selection attempts. Please wait a moment and try again.",
                429,
                "TOO_MANY_REQUESTS"
            );
        }

        next();
    } catch (error) {
        next(error);
    }
};

export default seatLockRateLimit;