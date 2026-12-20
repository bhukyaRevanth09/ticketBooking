import express from "express";

import {
    getMyTheatre,
    updateTheatreStatus,
    updateTheatre
} from "../../controllers/theatreController.js";

import {
    PERMISSIONS
} from "../../constants/role.js";

import { requirePermission } from "../../middleware/requirePremissions.js";
import { verifyTheatreOwnership } from "../../middleware/verifyTheatreOwnerShip.js";

import { managerAuth } from "./managerAuthRouter.js";

const router = express.Router();

// Get My Theatre
router.get(
    "/my-theatre",
    ...managerAuth,
    requirePermission(PERMISSIONS.THEATRE_READ),
    getMyTheatre
);

// Update Theatre Status
router.patch(
    "/theatres/:theatreId/status",
    ...managerAuth,
    requirePermission(PERMISSIONS.THEATRE_UPDATE),
    verifyTheatreOwnership,
    updateTheatreStatus
);

// Update Theatre
router.patch(
    "/theatres/:theatreId/theatre",
    ...managerAuth,
    requirePermission(PERMISSIONS.THEATRE_UPDATE),
    verifyTheatreOwnership,
    updateTheatre
);

export default router;