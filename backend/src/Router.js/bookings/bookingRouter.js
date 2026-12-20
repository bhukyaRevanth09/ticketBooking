import express from "express";

import {
    createBooking,
    getMyBookings,
    getBooking,
    cancelBooking
} from "../../controllers/bookingController.js";
import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";

const router = express.Router();

// every booking route needs a logged-in user
router.use(authenticateAccessToken);


router.get("/", getMyBookings);                  // list: must be above /:bookingId
router.post("/", createBooking);
router.post("/:bookingId/cancel", cancelBooking);
router.get("/:bookingId", getBooking);
export default router;