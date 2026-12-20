import express from "express";

import {
    getMyProfile,
    updateMyProfile
} from "../../controllers/AuthController.js";

import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";

const router = express.Router();

// All profile routes require authentication
router.use(authenticateAccessToken);

// Get my profile
router.get("/", getMyProfile);

// Update my profile
router.patch("/", updateMyProfile);

export default router;