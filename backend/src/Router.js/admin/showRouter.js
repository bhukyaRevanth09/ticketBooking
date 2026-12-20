import express from "express";

import {
    getAdminShows,
    getAdminShowTheatres,
    getAdminShowMovies,
    getShowById,
    updateShowStatus,
    updateShowBookingStatus,
    updateMovieBookingStatus,
    updateBookingStatusBulk
} from "../../controllers/showController.js";

import {
    PERMISSIONS,
    ROLES
} from "../../constants/role.js";

import { requireRole } from "../../middleware/requireRole.js";
import { requirePermission } from "../../middleware/requirePremissions.js";
import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";

const router = express.Router();

router.use(authenticateAccessToken);
router.use(requireRole(ROLES.SUPER_ADMIN));


/* ---------- fixed paths first (they must come before "/:showId") ---------- */

// Theatre panel: every theatre with its show counts for a day
// query: date, search
router.get(
    "/theatres",
    requirePermission(PERMISSIONS.SHOW_READ),
    getAdminShowTheatres
);

// Movie filter: movies that have shows on a day
// query: date, theatreId
router.get(
    "/movies",
    requirePermission(PERMISSIONS.SHOW_READ),
    getAdminShowMovies
);

// Bulk open / close booking for a theatre and / or a movie (optionally one date)
// body: { booking_status: "open" | "closed", theatre_id?, movie_id?, date? }
router.patch(
    "/booking-status",
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateBookingStatusBulk
);

// Old route: open / close booking for ALL shows of a movie (kept for compatibility)
// body: { booking_status: "open" | "closed", theatre_id?: number }
router.patch(
    "/movies/:movieId/booking-status",
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateMovieBookingStatus
);

// List shows of one day (paginated + filtered)
// query: date, theatreId, movieId, status, bookingStatus, search, page, limit
router.get(
    "/",
    requirePermission(PERMISSIONS.SHOW_READ),
    getAdminShows
);


/* ---------------------------- routes with :showId --------------------------- */

// Get show by ID
router.get(
    "/:showId",
    requirePermission(PERMISSIONS.SHOW_READ),
    getShowById
);

// Cancel / restore a show
// body: { status: "cancelled" | "scheduled" }
router.patch(
    "/:showId/status",
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateShowStatus
);

// Open / close booking of one show
// body: { booking_status: "open" | "closed" }
router.patch(
    "/:showId/booking-status",
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateShowBookingStatus
);

export default router;