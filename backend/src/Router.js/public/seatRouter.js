import express from "express";
import {
    getSeatById,
    getSeatsByScreen,
    getSeatsForShow,
    lockSeats
} from "../../controllers/seatController.js";
import seatLockRateLimit from "../../middleware/seatLockRateLimit.js";

const router = express.Router();

// Get seats of a screen
router.get(
    "/theatres/:theatreId/screens/:screenId/seats",
    getSeatsByScreen
);

// Get one seat
router.get(
    "/theatres/:theatreId/screens/:screenId/seats/:seatId",
    getSeatById
);

// Get seats for a particular show (user booking)
router.get(
    "/shows/:showId/seats",
    getSeatsForShow
);

// Hold the selected seats for a few minutes (user booking)
router.post(
    "/shows/:showId/seats/lock",
    seatLockRateLimit,
    lockSeats
);

export default router;