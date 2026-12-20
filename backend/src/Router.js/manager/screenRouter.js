import express from "express";

import {
    createScreen,
    getScreensByTheatreId,
    getScreenById,
    updateScreen,
    updateScreenStatus,
  
} from "../../controllers/screenController.js";

import { PERMISSIONS } from "../../constants/role.js";
import { requirePermission } from "../../middleware/requirePremissions.js";

import { managerAuth } from "./managerAuthRouter.js";

const router = express.Router();

// Create Screen
router.post(
    "/theatres/:theatreId/screens",
    ...managerAuth,
    requirePermission(PERMISSIONS.SCREEN_CREATE),
    createScreen
);

// Get All Screens
router.get(
    "/theatres/:theatreId/screens",
    ...managerAuth,
    requirePermission(PERMISSIONS.SCREEN_READ),
    getScreensByTheatreId
);

// Get Screen By ID
router.get(
    "/theatres/:theatreId/screens/:screenId",
    ...managerAuth,
    requirePermission(PERMISSIONS.SCREEN_READ),
    getScreenById
);

// Update Screen
router.patch(
    "/theatres/:theatreId/screens/:screenId",
    ...managerAuth,
    requirePermission(PERMISSIONS.SCREEN_UPDATE),
    updateScreen
);

// Update Screen Status
router.patch(
    "/theatres/:theatreId/screens/:screenId/status",
    ...managerAuth,
    requirePermission(PERMISSIONS.SCREEN_UPDATE),
    updateScreenStatus
);



export default router;