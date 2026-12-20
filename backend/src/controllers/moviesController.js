import movieService from "../service/movieService.js";
import asyncHandler from '../middleware/asyncHandler.js'


// CREATE MOVIE
export const createMovie = asyncHandler(
    async (req, res) => {

        const movieData = {
            ...req.body,
            createdBy: req.user?.id
        };

        const movie =
            await movieService.createMovie(movieData);

        return res.status(201).json({
            success: true,
            message: "Movie created successfully",
            data: movie
        });
    }
);


// GET ALL MOVIES

export const getAllMovies = asyncHandler(
    async (req, res) => {

        const movies =
            await movieService.getAllMovies();


        res.status(200).json({
            success: true,
            message: "Movies fetched successfully",
            data: movies
        });
    }
);


// GET MOVIE BY ID

export const getMovieById = asyncHandler(
    async (req, res) => {

        const { movieId } = req.params;


        const movie =
            await movieService.getMovieById(movieId);


        res.status(200).json({
            success: true,
            message: "Movie fetched successfully",
            data: movie
        });
    }
);


// UPDATE MOVIE

export const updateMovie = asyncHandler(
    async (req, res) => {

        const { movieId } = req.params;

        const movie =
            await movieService.updateMovie(
                movieId,
                req.body
            );


        res.status(200).json({
            success: true,
            message: "Movie updated successfully",
            data: movie
        });
    }
);

export const updateMovieStatus = asyncHandler(async (req, res) => {

    
    const movie = await movieService.changeMovieStatus(req.params.id, req.body);
    res.json({ success: true, data: movie });
});


// DELETE MOVIE

export const deleteMovie = asyncHandler(
    async (req, res) => {

        const { movieId } = req.params;


        const result =
            await movieService.deleteMovie(
                movieId
            );


        res.status(200).json({
            success: true,
            message: result.message,
            data: {
                id: result.id
            }
        });
    }
);