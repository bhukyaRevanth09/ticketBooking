import express from "express";

import {
    createSeat,
    createBulkSeats,
    getSeatsByScreen,
    getSeatById,
    updateSeat,
    updateSeatStatus,
    deleteSeat,
    updateSeatTypeRange,
    setSeatWalkway
} from "../../controllers/seatController.js";

import { PERMISSIONS } from "../../constants/role.js";
import { requirePermission } from "../../middleware/requirePremissions.js";

import { managerAuth } from "./managerAuthRouter.js";

const router = express.Router();

// Create Bulk Seats
router.post(
    "/theatres/:theatreId/screens/:screenId/seats/bulk",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_CREATE),
    createBulkSeats
);

// Update Seat Type Range
router.patch(
    "/theatres/:theatreId/screens/:screenId/seats/type-range",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_UPDATE),
    updateSeatTypeRange
);

// Update Seat Walkway
router.patch(
    "/theatres/:theatreId/screens/:screenId/seats/walkway",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_UPDATE),
    setSeatWalkway
);

// Create Single Seat
router.post(
    "/theatres/:theatreId/screens/:screenId/seats",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_CREATE),
    createSeat
);

// Get All Seats
router.get(
    "/theatres/:theatreId/screens/:screenId/seats",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_READ),
    getSeatsByScreen
);

// Get Seat By ID
router.get(
    "/theatres/:theatreId/screens/:screenId/seats/:seatId",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_READ),
    getSeatById
);

// Update Seat
router.patch(
    "/theatres/:theatreId/screens/:screenId/seats/:seatId",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_UPDATE),
    updateSeat
);

// Update Seat Status
router.patch(
    "/theatres/:theatreId/screens/:screenId/seats/:seatId/status",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_UPDATE),
    updateSeatStatus
);

// Delete Seat
router.delete(
    "/theatres/:theatreId/screens/:screenId/seats/:seatId",
    ...managerAuth,
    requirePermission(PERMISSIONS.SEAT_DELETE),
    deleteSeat
);

export default router;