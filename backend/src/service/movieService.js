import movieRepository from '../respositories/movieRepository.js';
import AppError from '../errors/AppError.js'
import pool from '../config/db.js';


// undefined = leave unchanged, null = until stopped, number = fixed days
const parseRunDays = (value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
 
    if (!Number.isInteger(value) || value < 1 || value > 3650) {
        throw new AppError(
            "Run period must be between 1 and 3650 days.",
            400,
            "INVALID_RUN_DAYS"
        );
    }
 
    return value;
};

class movieService {

    // Create movie
async createMovie(data) {

    const {
        title,
        description,
        duration,
        language,
        genre,
        releaseDate,
        certificate,
        posterUrl,
        bannerUrl,
        trailerUrl,
        status,
        createdBy
    } = data;





   
    // Required fields
   

    if (!title || !title.trim()) {
        throw new AppError(
            "Movie title is required",
            400,
            "MOVIE_TITLE_REQUIRED"
        );
    }


    if (!language || !language.trim()) {
        throw new AppError(
            "Movie language is required",
            400,
            "MOVIE_LANGUAGE_REQUIRED"
        );
    }


   
    // Duplicate movie
   

    const existingMovie =
        await movieRepository.findMovieByTitle(
            title.trim()
        );

    if (existingMovie) {
        throw new AppError(
            "Movie already exists",
            409,
            "MOVIE_ALREADY_EXISTS"
        );
    }


   
    // Duration validation
   

    if (
        duration !== undefined &&
        duration !== null &&
        duration !== ""
    ) {

        const movieDuration = Number(duration);

        if (
            !Number.isInteger(movieDuration) ||
            movieDuration <= 0
        ) {
            throw new AppError(
                "Duration must be a positive number",
                400,
                "INVALID_MOVIE_DURATION"
            );
        }
    }


    // Create movie
   

    const movieId =
        await movieRepository.createMovie({

            title: title.trim(),

            description:
                description?.trim() || null,

            duration:
                duration !== undefined &&
                duration !== null &&
                duration !== ""
                    ? Number(duration)
                    : null,

            language:
                language.trim(),

            genre:
                genre?.trim() || null,

            releaseDate:
                releaseDate || null,

            certificate:
                certificate?.trim() || null,

            posterUrl:
                posterUrl?.trim() || null,

            bannerUrl:
                bannerUrl?.trim() || null,

            trailerUrl:
                trailerUrl?.trim() || null,

            status:
                status || "upcoming",

            createdBy:
                createdBy || null
        });


    return await movieRepository.findMovieById(movieId);
}


    // Get movie
    async getMovieById(movieId) {

        if (!movieId) {

            throw new AppError(
                "Movie ID is required",
                400,
                "MOVIE_ID_REQUIRED"
            );
        }


        const movie =
            await movieRepository.findMovieById(movieId);


        if (!movie) {

            throw new AppError(
                "Movie not found",
                404,
                "MOVIE_NOT_FOUND"
            );
        }


        return movie;
    }


    // Get all movies
    async getAllMovies() {

        return await movieRepository.getAllMovies();
    }



// Update movie
async updateMovie(movieId, data) {

   
    // Movie ID validation
   


    if (!movieId) {
        throw new AppError(
            "Movie ID is required",
            400,
            "MOVIE_ID_REQUIRED"
        );
    }


   
    // Check movie exists
   

    const existingMovie =
        await movieRepository.findMovieById(movieId);

    if (!existingMovie) {
        throw new AppError(
            "Movie not found",
            404,
            "MOVIE_NOT_FOUND"
        );
    }


   
    // Allowed fields
   

  const fieldMap = {
    title: "title",
    description: "description",
    duration: "duration",
    language: "language",
    genre: "genre",
    releaseDate: "release_date",
    certificate: "certificate",
    posterUrl: "poster_url",
    bannerUrl: "banner_url",
    trailerUrl: "trailer_url",
    status: "status"
};

const updateData = {};

for (const [frontendField, dbField] of Object.entries(fieldMap)) {
    if (data[frontendField] !== undefined) {
        updateData[dbField] = data[frontendField];
    }
}



  
    // No fields


    if (Object.keys(updateData).length === 0) {
        throw new AppError(
            "No fields provided for update",
            400,
            "NO_UPDATE_FIELDS"
        );
    }


    // Title validation


    if (updateData.title !== undefined) {

        if (
            typeof updateData.title !== "string" ||
            !updateData.title.trim()
        ) {
            throw new AppError(
                "Movie title cannot be empty",
                400,
                "INVALID_MOVIE_TITLE"
            );
        }

        updateData.title =
            updateData.title.trim();
    }


  
    // Language validation
   

    if (updateData.language !== undefined) {

        if (
            typeof updateData.language !== "string" ||
            !updateData.language.trim()
        ) {
            throw new AppError(
                "Movie language cannot be empty",
                400,
                "INVALID_MOVIE_LANGUAGE"
            );
        }

        updateData.language =
            updateData.language.trim();
    }


  
    // Description
   

    if (updateData.description !== undefined) {

        updateData.description =
            updateData.description?.trim() || null;
    }



    // Genre


    if (updateData.genre !== undefined) {

        updateData.genre =
            updateData.genre?.trim() || null;
    }


  
    // Certificate


    if (updateData.certificate !== undefined) {

        updateData.certificate =
            updateData.certificate?.trim() || null;
    }



    // Poster URL
   

    if (updateData.poster_url !== undefined) {

        updateData.poster_url =
            updateData.poster_url?.trim() || null;
    }


   
    // Banner URL
   

    if (updateData.banner_url !== undefined) {

        updateData.banner_url =
            updateData.banner_url?.trim() || null;
    }


   
    // Trailer URL
   

    if (updateData.trailer_url !== undefined) {

        updateData.trailer_url =
            updateData.trailer_url?.trim() || null;
    }


   
    // Duration validation
   

    if (
        updateData.duration !== undefined &&
        updateData.duration !== null &&
        updateData.duration !== ""
    ) {

        const movieDuration =
            Number(updateData.duration);

        if (
            !Number.isInteger(movieDuration) ||
            movieDuration <= 0
        ) {
            throw new AppError(
                "Duration must be a positive number",
                400,
                "INVALID_MOVIE_DURATION"
            );
        }

        updateData.duration =
            movieDuration;
    }


   
    // Duplicate title
   

    if (updateData.title !== undefined) {

        const duplicate =
            await movieRepository.findMovieByTitle(
                updateData.title
            );

        if (
            duplicate &&
            Number(duplicate.id) !== Number(movieId)
        ) {
            throw new AppError(
                "Movie with this title already exists",
                409,
                "MOVIE_ALREADY_EXISTS"
            );
        }
    }


   
    // Update movie
   



    const updated =
        await movieRepository.updateMovie(
            movieId,
            updateData
        );


    if (!updated) {
        throw new AppError(
            "Movie was not updated",
            400,
            "MOVIE_UPDATE_FAILED"
        );
    }


   
    // Return updated movie
   

    return await movieRepository.findMovieById(
        movieId
    );
}

 
async changeMovieStatus(movieId, { action, release_date, reason, run_days } = {}) {
 
    const runDays = parseRunDays(run_days);
 
    const movie = await movieRepository.findMovieById(movieId);
    if (!movie) {
        throw new AppError("Movie not found.", 404, "MOVIE_NOT_FOUND");
    }
 
    // optional ", run_days = ?" part, only when the admin sent a value
    const runSql = runDays === undefined ? "" : ", run_days = ?";
    const runParams = runDays === undefined ? [] : [runDays];
 
    const conn = await pool.getConnection();
 
    try {
        await conn.beginTransaction();
 
        if (action === "schedule") {
 
            // YYYY-MM-DD, today or later
            if (!/^\d{4}-\d{2}-\d{2}$/.test(release_date || "")) {
                throw new AppError("A valid release date is required.", 400, "INVALID_DATE");
            }
 
            const [[check]] = await conn.execute(
                "SELECT (? < CURDATE()) AS is_past",
                [release_date]
            );
 
            if (check.is_past) {
                throw new AppError("Release date cannot be in the past.", 400, "DATE_IN_PAST");
            }
 
            // no live shows may start before the new release date
            const [[clash]] = await conn.execute(
                `SELECT COUNT(*) AS total
                 FROM shows
                 WHERE movie_id = ?
                   AND status IN ('scheduled', 'running')
                   AND DATE(start_time) < ?`,
                [movieId, release_date]
            );
 
            if (clash.total > 0) {
                throw new AppError(
                    "This movie has shows before that date. Cancel or move them first.",
                    409,
                    "SHOWS_BEFORE_RELEASE"
                );
            }
 
            await conn.execute(
                `UPDATE movies
                 SET release_date = ?,
                     status = IF(? <= CURDATE(), 'released', 'upcoming'),
                     status_reason = NULL,
                     status_changed_at = NOW()
                     ${runSql}
                 WHERE id = ?`,
                [release_date, release_date, ...runParams, movieId]
            );
 
        } else if (action === "release_now") {
 
            await conn.execute(
                `UPDATE movies
                 SET release_date = IF(release_date > CURDATE() OR status = 'inactive',
                                       CURDATE(), release_date),
                     status = 'released',
                     status_reason = NULL,
                     status_changed_at = NOW()
                     ${runSql}
                 WHERE id = ?`,
                [...runParams, movieId]
            );
 
        } else if (action === "run_period") {
 
            if (runDays === undefined) {
                throw new AppError("Run period is required.", 400, "RUN_DAYS_REQUIRED");
            }
 
            if (movie.status === "inactive") {
                throw new AppError(
                    "Re-release the movie before changing its run period.",
                    409,
                    "MOVIE_INACTIVE"
                );
            }
 
            await conn.execute(
                "UPDATE movies SET run_days = ? WHERE id = ?",
                [runDays, movieId]
            );
 
        } else if (action === "stop") {
 
            if (!reason?.trim()) {
                throw new AppError("A reason is required to stop a movie.", 400, "REASON_REQUIRED");
            }
 
            await conn.execute(
                `UPDATE movies
                 SET status = 'inactive',
                     status_reason = ?,
                     status_changed_at = NOW()
                 WHERE id = ?`,
                [reason.trim().slice(0, 255), movieId]
            );
 
            // cancel every show that hasn't finished yet
            await conn.execute(
                `UPDATE shows
                 SET status = 'cancelled'
                 WHERE movie_id = ?
                   AND status IN ('scheduled', 'running')
                   AND end_time > NOW()`,
                [movieId]
            );
 
        } else {
            throw new AppError("Unknown action.", 400, "INVALID_ACTION");
        }
 
        await conn.commit();
 
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
 
    return movieRepository.findMovieById(movieId);
}


    // Delete movie
    async deleteMovie(movieId) {

        const existingMovie =
            await movieRepository.findMovieById(movieId);


        if (!existingMovie) {

            throw new AppError(
                "Movie not found",
                404,
                "MOVIE_NOT_FOUND"
            );
        }


        await movieRepository.deleteMovie(movieId);


        return {
            id: movieId,
            message: "Movie deleted successfully"
        };
    }

}

export default new movieService();