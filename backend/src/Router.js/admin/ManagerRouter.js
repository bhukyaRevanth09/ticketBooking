import express from "express";

import {
    createTheaterManager,
    deactivateManager,
    getAllManagers,
    getManagerById,
    activateManager,
    assignTheatreToManager
} from "../../controllers/ManagerController.js";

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

// Create / Invite Theatre Manager
router.post(
    "/theatre-manager",
    requirePermission(PERMISSIONS.MANAGER_CREATE),
    createTheaterManager
);

// Get All Theatre Managers
router.get(
    "/managers",
    requirePermission(PERMISSIONS.MANAGER_READ),
    getAllManagers
);

// Get Manager By ID
router.get(
    "/managers/:managerId",
    requirePermission(PERMISSIONS.MANAGER_READ),
    getManagerById
);

// Assign Theatre To Manager
router.patch(
    "/managers/:managerId/theatre",
    requirePermission(PERMISSIONS.MANAGER_UPDATE),
    assignTheatreToManager
);

// Deactivate Theatre Manager
router.patch(
    "/manager/:managerId/deactivation",
    requirePermission(PERMISSIONS.MANAGER_DELETE),
    deactivateManager
);

// Activate Theatre Manager
router.patch(
    "/manager/:managerId/activation",
    requirePermission(PERMISSIONS.MANAGER_UPDATE),
    activateManager
);

export default router;