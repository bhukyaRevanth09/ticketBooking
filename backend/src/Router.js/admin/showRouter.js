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




router.get(
    "/theatres",
    requirePermission(PERMISSIONS.SHOW_READ),
    getAdminShowTheatres
);


router.get(
    "/movies",
    requirePermission(PERMISSIONS.SHOW_READ),
    getAdminShowMovies
);


router.patch(
    "/booking-status",
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateBookingStatusBulk
);

router.patch(
    "/movies/:movieId/booking-status",
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateMovieBookingStatus
);


router.get(
    "/",
    requirePermission(PERMISSIONS.SHOW_READ),
    getAdminShows
);


router.get(
    "/:showId",
    requirePermission(PERMISSIONS.SHOW_READ),
    getShowById
);


router.patch(
    "/:showId/status",
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateShowStatus
);


router.patch(
    "/:showId/booking-status",
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateShowBookingStatus
);

export default router;