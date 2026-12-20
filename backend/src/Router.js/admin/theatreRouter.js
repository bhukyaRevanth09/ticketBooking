import express from "express";

import {
    createTheatre,
    updateTheatre,
    updateTheatreStatus,
    getAllTheatres,
    getTheatreById
} from "../../controllers/theatreController.js";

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

// Create Theatre
router.post(
    "/",
    requirePermission(PERMISSIONS.THEATRE_CREATE),
    createTheatre
);

// Get All Theatres
router.get(
    "/",
    requirePermission(PERMISSIONS.THEATRE_READ),
    getAllTheatres
);

// Get Theatre By ID
router.get(
    "/:theatreId",
    requirePermission(PERMISSIONS.THEATRE_READ),
    getTheatreById
);

// Update Theatre
router.patch(
    "/:theatreId",
    requirePermission(PERMISSIONS.THEATRE_UPDATE),
    updateTheatre
);

// Update Theatre Status
router.patch(
    "/:theatreId/status",
    requirePermission(PERMISSIONS.THEATRE_UPDATE),
    updateTheatreStatus
);

export default router;