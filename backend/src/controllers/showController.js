import showService from "../service/showService.js";
import asyncHandler from "../middleware/asyncHandler.js";


// CREATE SHOW
export const createShow = asyncHandler(async (req, res) => {

    const { theatreId } = req.params;

    const show = await showService.createShow(
        theatreId,
        req.body
    );

    return res.status(201).json({
        success: true,
        message: "Show created successfully",
        data: show
    });
});


// GET ALL SHOWS (manager: one theatre)
export const getAllShows = asyncHandler(async (req, res) => {
 
    const { theatreId } = req.params;

    const shows = await showService.getShowsByTheatre(
        theatreId
    );

    return res.status(200).json({
        success: true,
        data: shows
    });
});


// ADMIN: one day of shows, filtered + paginated
// query: date, theatreId, movieId, status, bookingStatus, search, page, limit

export const getAdminShows = asyncHandler(async (req, res) => {
     
    const result = await showService.getAdminShows(req.query);
   
    return res.status(200).json({
        success: true,
        data: result.shows,
        pagination: result.pagination
    });
});


// ADMIN: theatre panel (show counts for one day)

export const getAdminShowTheatres = asyncHandler(async (req, res) => {
  

    const data = await showService.getAdminTheatreSummary(req.query);

    return res.status(200).json({
        success: true,
        data            // { theatres: [...], totals: { total_shows, open_shows } }
    });
});


// ADMIN: movies that have shows on a day

export const getAdminShowMovies = asyncHandler(async (req, res) => {
   

    const data = await showService.getAdminMovieSummary(req.query);

    return res.status(200).json({
        success: true,
        data
    });
});


// ADMIN: bulk open / close booking
// body: { booking_status, theatre_id?, movie_id?, date? }

export const updateBookingStatusBulk = asyncHandler(async (req, res) => {

    const data = await showService.updateBookingStatusBulk(req.body);

    return res.status(200).json({
        success: true,
        message: `Booking ${req.body.booking_status} for ${data.updated} show(s)`,
        data
    });
});


export const getMovieShows = asyncHandler(async (req, res) => {

  
    const { movieId } = req.params;

    const shows = await showService.getPublicShowsByMovie(movieId);

    return res.status(200).json({
        success: true,
        data: shows
    });
});


// PUBLIC: one show with its category prices (booking page)
export const getPublicShowById = asyncHandler(async (req, res) => {

    const { showId } = req.params;

    const show = await showService.getPublicShowById(showId);

    return res.status(200).json({
        success: true,
        data: show
    });
});


// GET SHOW BY ID
// Manager route has :theatreId (ownership is checked).
// Admin route has none, so it is null = any theatre.

export const getShowById = asyncHandler(async (req, res) => {
    

    const { showId } = req.params;
    const theatreId = req.params.theatreId || null;

    const show = await showService.getShowById(
        showId,
        theatreId
    );

    return res.status(200).json({
        success: true,
        data: show
    });
});


// GET SHOWS BY THEATRE

export const getShowsByTheatre = asyncHandler(async (req, res) => {

    const { theatreId } = req.params;
    

    const shows = await showService.getShowsByTheatre(
        theatreId
    );

    return res.status(200).json({
        success: true,
        data: shows
    });
});


// PUBLIC: shows of a theatre for the theatre details page
export const getTheatreShows = asyncHandler(async (req, res) => {

    const { theatreId } = req.params;

    const shows = await showService.getPublicShowsByTheatre(theatreId);

    return res.status(200).json({
        success: true,
        data: shows
    });
});


// UPDATE SHOW

export const updateShow = asyncHandler(async (req, res) => {

    const { theatreId, showId } = req.params;

    const show = await showService.updateShow(
        showId,
        theatreId,
        req.body
    );

    return res.status(200).json({
        success: true,
        message: "Show updated successfully",
        data: show
    });
});


// UPDATE SHOW STATUS (cancel / restore)
// Works for manager (with :theatreId) and admin (without).

export const updateShowStatus = asyncHandler(async (req, res) => {

    const { showId } = req.params;
    const theatreId = req.params.theatreId || null;
    const { status } = req.body;

    const show = await showService.updateShowStatus(
        showId,
        status,
        theatreId
    );

    return res.status(200).json({
        success: true,
        message: "Show status updated successfully",
        data: show
    });
});


// DELETE SHOW

export const deleteShow = asyncHandler(async (req, res) => {

    const { theatreId, showId } = req.params;

    await showService.deleteShow(
        showId,
        theatreId
    );

    return res.status(200).json({
        success: true,
        message: "Show deleted successfully"
    });
});


// GET Theatres shows by Movie

export const getTheatresShowsByMovie = asyncHandler(async (req, res) => {
   

    const { movieId } = req.params;

    const data = await showService.getTheatresByMovie(movieId);

    return res.status(200).json({
        success: true,
        message: "Theatres fetched successfully",
        data            // { movie: {...}, theatres: [ { ..., shows: [...] } ] }
    });
});


// Manager: /theatres/:theatreId/shows/:showId/booking-status
// Admin:   /shows/:showId/booking-status  (no theatreId, so null = any theatre)
export const updateShowBookingStatus = asyncHandler(async (req, res) => {

    const { showId } = req.params;
    const theatreId = req.params.theatreId || null;
    const { booking_status } = req.body;

    const show = await showService.updateBookingStatus(
        showId,
        booking_status,
        theatreId
    );

    return res.status(200).json({
        success: true,
        message: `Booking ${booking_status}`,
        data: show
    });
});


// Admin: all shows of a movie (old route, kept for compatibility)
export const updateMovieBookingStatus = asyncHandler(async (req, res) => {

    const { movieId } = req.params;
    const { booking_status, theatre_id } = req.body;

    const data = await showService.updateBookingStatusByMovie(
        movieId,
        booking_status,
        theatre_id || null
    );

    return res.status(200).json({
        success: true,
        message: `Booking ${booking_status} for ${data.updated} show(s)`,
        data
    });
});