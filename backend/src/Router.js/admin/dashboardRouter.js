import express from "express";

import { getDashboardStats } from "../../controllers/dashboardController.js";

import { ROLES } from "../../constants/role.js";
import { requireRole } from "../../middleware/requireRole.js";
import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";

const router = express.Router();

router.use(authenticateAccessToken);
router.use(requireRole(ROLES.SUPER_ADMIN));

router.get("/", getDashboardStats);

export default router;