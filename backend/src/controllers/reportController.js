import reportService from "../service/reportService.js";
import reportRepository from "../respositories/reportRepository.js";
import asyncHandler from "../middleware/asyncHandler.js";
import AppError from "../errors/AppError.js";

const send = (res, data) => res.status(200).json({ success: true, data });

// ADMIN: all theatres, optional ?theatre_id=
const adminTheatreId = (query) => Number(query.theatre_id) || null;

export const adminSummary = asyncHandler(async (req, res) =>
    send(res, await reportService.getSummary(adminTheatreId(req.query))));

export const adminTheatres = asyncHandler(async (req, res) =>
    send(res, await reportService.getTheatres()));

export const adminShows = asyncHandler(async (req, res) =>
    send(res, await reportService.getShows(req.query, adminTheatreId(req.query))));

export const adminBookingAnalytics = asyncHandler(async (req, res) =>
    send(res, await reportService.getAnalytics()));

// MANAGER: theatre id comes from the logged-in user, never from the request
export const managerSummary = asyncHandler(async (req, res) => {
    const theatreId = await reportService.getManagerTheatreId(req.user.id);
    send(res, await reportService.getSummary(theatreId));
});

export const managerShows = asyncHandler(async (req, res) => {
    const theatreId = await reportService.getManagerTheatreId(req.user.id);
    send(res, await reportService.getShows(req.query, theatreId));
});

export const managerShowBookings = asyncHandler(async (req, res) => {
    const theatreId = await reportService.getManagerTheatreId(req.user.id);
    const show = await reportRepository.findTheatreShow(req.params.showId, theatreId);

    // a manager must never see another theatre's customers
    if (!show) throw new AppError("Show not found", 404, "SHOW_NOT_FOUND");

    send(res, await reportRepository.getShowBookings(show.id));
});