import express from "express";
import {
    getAllTheatres,
    getTheatreById,

} from "../../controllers/theatreController.js";

 import { getTheatreShows } from "../../controllers/showController.js";
const router = express.Router();

router.get("/", getAllTheatres);
router.get("/:theatreId", getTheatreById);
router.get("/:theatreId/shows", getTheatreShows);

export default router;