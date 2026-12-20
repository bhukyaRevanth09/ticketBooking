import express from "express";
import { createOrder, verifyPayment, razorpayWebhook } from "../../controllers/paymentController.js";
import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js"; // use the same auth middleware your user routes use

const router = express.Router();

// Public: called by Razorpay servers, protected by signature instead of login
router.post("/webhook", razorpayWebhook);

// Logged-in user only
router.post("/create-order", authenticateAccessToken, createOrder);
router.post("/verify", authenticateAccessToken, verifyPayment);

export default router;