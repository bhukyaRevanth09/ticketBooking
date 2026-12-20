import express from "express";

import {
    createMovie,
    updateMovie,
    updateMovieStatus,
    deleteMovie,
    getAllMovies,
    getMovieById
} from "../../controllers/moviesController.js";

import {
    PERMISSIONS,
    ROLES
} from "../../constants/role.js";

import { requireRole } from "../../middleware/requireRole.js";
import { requirePermission } from "../../middleware/requirePremissions.js";
import { authenticateAccessToken } from "../../middleware/authenticateAccessToken.js";

const router = express.Router();

router.use(authenticateAccessToken);
router.use(requireRole(ROLES.SUPER_ADMIN));

// Create Movie
router.post(
    "/",
    requirePermission(PERMISSIONS.MOVIE_CREATE),
    createMovie
);

// Get All Movies
router.get(
    "/",
    requirePermission(PERMISSIONS.MOVIE_READ),
    getAllMovies
);

// Get Movie By ID
router.get(
    "/:movieId",
    requirePermission(PERMISSIONS.MOVIE_READ),
    getMovieById
);

// Update Movie
router.patch(
    "/:movieId",
    requirePermission(PERMISSIONS.MOVIE_UPDATE),
    updateMovie
);

// Update Movie Status
router.patch(
    "/:id/status",
    requirePermission(PERMISSIONS.MOVIE_UPDATE),
    updateMovieStatus
);

// Delete Movie
router.delete(
    "/:movieId",
    requirePermission(PERMISSIONS.MOVIE_DELETE),
    deleteMovie
);

export default router;