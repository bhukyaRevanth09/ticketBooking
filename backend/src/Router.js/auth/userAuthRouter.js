import express from "express";

import {
    userSignup,
    reSendUserOtp,
    verifyingOtpAndcreateUser,
    userLogin,
    refreshTokenController,
    revokeSession,
    revokeAllSessions
} from "../../controllers/AuthController.js";

import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";

const router = express.Router();

// Signup
router.post("/signup", userSignup);

// Resend OTP
router.post("/resend-otp", reSendUserOtp);

// Verify OTP
router.post("/verify-otp", verifyingOtpAndcreateUser);

// Login
router.post("/login", userLogin);

// Refresh token
router.post("/refresh", refreshTokenController);

// Logout
router.post("/logout", revokeSession);

// Logout from all sessions
router.post("/logout-all",authenticateAccessToken,revokeAllSessions);

export default router;