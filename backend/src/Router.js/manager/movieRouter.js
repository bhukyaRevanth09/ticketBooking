import express from "express";

import {
    getAllMovies,
    getMovieById
} from "../../controllers/moviesController.js";

import { PERMISSIONS } from "../../constants/role.js";
import { requirePermission } from "../../middleware/requirePremissions.js";

import { managerAuth } from "./managerAuthRouter.js";

const router = express.Router();

// Get All Movies
router.get(
    "/movies",
    ...managerAuth,
    requirePermission(PERMISSIONS.THEATRE_READ),
    getAllMovies
);

// Get Movie By ID
router.get(
    "/movies/:movieId",
    ...managerAuth,
    requirePermission(PERMISSIONS.THEATRE_READ),
    getMovieById
);

export default router;