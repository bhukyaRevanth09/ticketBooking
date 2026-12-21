import express from "express";
import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";
import { managerSummary,managerShows,managerShowBookings } from "../../controllers/reportController.js";

const router = express.Router();
router.use(authenticateAccessToken);

router.get("/summary", managerSummary);
router.get("/shows", managerShows);
router.get("/shows/:showId/bookings", managerShowBookings);

export default router;