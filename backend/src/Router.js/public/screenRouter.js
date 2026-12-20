import express from "express";
import {
    getScreenById,
    getScreensByTheatreId
} from "../../controllers/screenController.js";

const router = express.Router();

router.get("/theatres/:theatreId/screens", getScreensByTheatreId);
router.get("/theatres/:theatreId/screens/:screenId", getScreenById);

export default router;