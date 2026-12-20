import express from "express";

import {
    createShow,
    getAllShows,
    getShowById,
    updateShow,
    updateShowStatus,
    updateShowBookingStatus,
    deleteShow
} from "../../controllers/showController.js";

import { PERMISSIONS } from "../../constants/role.js";
import { requirePermission } from "../../middleware/requirePremissions.js";

import { managerAuth } from "./managerAuthRouter.js";

const router = express.Router();

// Create Show
router.post(
    "/theatres/:theatreId/shows",
    ...managerAuth,
    requirePermission(PERMISSIONS.SHOW_CREATE),
    createShow
);

// Get All Shows
router.get(
    "/theatres/:theatreId/shows",
    ...managerAuth,
    requirePermission(PERMISSIONS.SHOW_READ),
    getAllShows
);

// Get Show By ID
router.get(
    "/theatres/:theatreId/shows/:showId",
    ...managerAuth,
    requirePermission(PERMISSIONS.SHOW_READ),
    getShowById
);

// Update Show
router.patch(
    "/theatres/:theatreId/shows/:showId",
    ...managerAuth,
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateShow
);

// Update Show Status
router.patch(
    "/theatres/:theatreId/shows/:showId/status",
    ...managerAuth,
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateShowStatus
);


// update show booking status
router.patch(
    "/theatres/:theatreId/shows/:showId/booking-status",
    ...managerAuth,
    requirePermission(PERMISSIONS.SHOW_UPDATE),
    updateShowBookingStatus,
  
);

// Delete Show
router.delete(
    "/theatres/:theatreId/shows/:showId",
    ...managerAuth,
    requirePermission(PERMISSIONS.SHOW_DELETE),
    deleteShow
);

export default router;