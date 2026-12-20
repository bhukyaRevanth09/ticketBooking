import express from "express";

import {
    suspendedUser,
    ActiveUser,
    getUsers,
    getAllUser
} from "../../controllers/AuthController.js";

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

// Get All Users
router.get(
    "/",
    requirePermission(PERMISSIONS.USER_READ),
    getAllUser
);

// Get User By ID
router.get(
    "/:userId",
    requirePermission(PERMISSIONS.USER_READ),
    getUsers
);

// Suspend User
router.patch(
    "/:userId/suspend",
    requirePermission(PERMISSIONS.USER_UPDATE),
    suspendedUser
);

// Activate User
router.patch(
    "/:userId/activate",
    requirePermission(PERMISSIONS.USER_UPDATE),
    ActiveUser
);

export default router;