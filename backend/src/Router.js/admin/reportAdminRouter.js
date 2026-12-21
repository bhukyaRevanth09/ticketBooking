import express from "express";
import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";
import AppError from "../../errors/AppError.js";

import { adminSummary,adminTheatres,adminShows } from "../../controllers/reportController.js";

const ADMIN_ROLE_ID = 1; // check your admin role id

const adminOnly = (req, res, next) =>
    Number(req.user?.role_id) === ADMIN_ROLE_ID
        ? next()
        : next(new AppError("Admin access only", 403, "FORBIDDEN"));

const router = express.Router();
router.use(authenticateAccessToken, adminOnly);

router.get("/summary", adminSummary);
router.get("/theatres", adminTheatres);
router.get("/shows", adminShows);

export default router;