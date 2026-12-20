import express from "express";

import {
    acceptManagerInvitation
} from "../../controllers/ManagerController.js";

import { ROLES } from "../../constants/role.js";

import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";
import { requireRole } from "../../middleware/requireRole.js";
import verifyTheatreManager from "../../middleware/verifyTheatreManager.js";

const router = express.Router();

// Accept manager invitation
// No login required
router.post("/accept-manager", acceptManagerInvitation);

// Common middleware for protected manager routes
export const managerAuth = [
    authenticateAccessToken,
    requireRole(ROLES.THEATRE_MANAGER),
    verifyTheatreManager
];

export default router;