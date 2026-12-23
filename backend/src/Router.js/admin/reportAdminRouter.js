import express from "express";

import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";
import { requireRole } from "../../middleware/requireRole.js";
import { requirePermission } from "../../middleware/requirePremissions.js";

import {
    adminSummary,
    adminTheatres,
    adminShows,
    adminBookingAnalytics
} from "../../controllers/reportController.js";

import { PERMISSIONS, ROLES } from "../../constants/role.js";

const router = express.Router();

// 1. Authentication
router.use(authenticateAccessToken);

// 2. Role validation
router.use(requireRole(ROLES.SUPER_ADMIN));

// 3. Individual permission validation
router.get("/summary", requirePermission(PERMISSIONS.REPORT_READ), adminSummary);
router.get("/theatres", requirePermission(PERMISSIONS.REPORT_READ), adminTheatres);
router.get("/shows", requirePermission(PERMISSIONS.REPORT_READ), adminShows);
router.get("/bookings/analytics", requirePermission(PERMISSIONS.REPORT_READ), adminBookingAnalytics);

export default router;