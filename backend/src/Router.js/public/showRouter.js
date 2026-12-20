import express from "express";
import {
    getMovieShows,
    getPublicShowById,
    getTheatreShows,
    getTheatresShowsByMovie
} from "../../controllers/showController.js";

const router = express.Router();

router.get("/movies/:movieId/shows", getMovieShows);
router.get("/movies/:movieId/theatres", getTheatresShowsByMovie);
router.get("/theatres/:theatreId/shows", getTheatreShows);
router.get("/:showId", getPublicShowById);

export default router;