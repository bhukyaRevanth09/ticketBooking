import asyncHandler from "../middleware/asyncHandler.js";
import seatService from "../service/seatService.js";

// CREATE ONE SEAT
export const createSeat = asyncHandler(async (req, res) => {
    const { theatreId, screenId } = req.params;
    const { seatRow, seatNumber, seatType, gapAfter } = req.body;

    const seat = await seatService.createSeat({
        theatreId, screenId, seatRow, seatNumber, seatType, gapAfter
    });

    return res.status(201).json({
        success: true,
        message: "Seat created successfully",
        data: seat
    });
});

// CREATE BULK SEATS
export const createBulkSeats = asyncHandler(async (req, res) => {
    const { theatreId, screenId } = req.params;
    const { rows } = req.body;

    const result = await seatService.createBulkSeats({
        theatreId, screenId, rows
    });

    return res.status(201).json({
        success: true,
        message: "Seats created successfully",
        data: result
    });
});

// GET ALL SEATS OF SCREEN
export const getSeatsByScreen = asyncHandler(async (req, res) => {
    const { theatreId, screenId } = req.params;

    const seats = await seatService.getSeatsByScreen({ theatreId, screenId });

    return res.status(200).json({
        success: true,
        message: "Seats fetched successfully",
        data: seats
    });
});

// GET ONE SEAT
export const getSeatById = asyncHandler(async (req, res) => {
    const { theatreId, screenId, seatId } = req.params;

    const seat = await seatService.getSeatById({ theatreId, screenId, seatId });

    return res.status(200).json({
        success: true,
        message: "Seat fetched successfully",
        data: seat
    });
});

// UPDATE SEAT (seatType and/or gapAfter)
export const updateSeat = asyncHandler(async (req, res) => {
    const { theatreId, screenId, seatId } = req.params;
    const { seatType, gapAfter } = req.body;

    const seat = await seatService.updateSeat({
        theatreId, screenId, seatId, seatType, gapAfter
    });

    return res.status(200).json({
        success: true,
        message: "Seat updated successfully",
        data: seat
    });
});

// SET CATEGORY FOR A RANGE OF ROWS
export const updateSeatTypeRange = asyncHandler(async (req, res) => {
    const { theatreId, screenId } = req.params;
    const { fromRow, toRow, seatType } = req.body;

    const result = await seatService.updateTypeByRowRange({
        theatreId, screenId, fromRow, toRow, seatType
    });

    return res.status(200).json({
        success: true,
        message: "Seat categories updated successfully",
        data: result
    });
});

// ADD / REMOVE A WALKWAY AFTER SEAT NUMBER N
export const setSeatWalkway = asyncHandler(async (req, res) => {
    const { theatreId, screenId } = req.params;
    const { number, on } = req.body;

    const result = await seatService.setWalkway({
        theatreId, screenId, number, on
    });

    return res.status(200).json({
        success: true,
        message: "Walkway updated successfully",
        data: result
    });
});

// UPDATE SEAT STATUS
export const updateSeatStatus = asyncHandler(async (req, res) => {
    const { theatreId, screenId, seatId } = req.params;
    const { status } = req.body;

    const seat = await seatService.updateSeatStatus({
        theatreId, screenId, seatId, status
    });

    return res.status(200).json({
        success: true,
        message: "Seat status updated successfully",
        data: seat
    });
});

// DELETE SEAT
export const deleteSeat = asyncHandler(async (req, res) => {
    const { theatreId, screenId, seatId } = req.params;

    await seatService.deleteSeat({ theatreId, screenId, seatId });

    return res.status(200).json({
        success: true,
        message: "Seat deleted successfully"
    });
});


// GET SEATS FOR A PARTICULAR SHOW (USER BOOKING)
export const getSeatsForShow = asyncHandler(async (req, res) => {
    const { showId } = req.params;
    const { lockToken } = req.query; // optional: the user's own seat hold

    const seats = await seatService.getSeatsForShow({ showId, lockToken });

    return res.status(200).json({
        success: true,
        message: "Show seats fetched successfully",
        data: seats
    });
});

// HOLD SEATS FOR A SHOW (USER BOOKING)
export const lockSeats = asyncHandler(async (req, res) => {
    const { showId } = req.params;
    const { seatIds, lockToken } = req.body;
  

    const result = await seatService.lockSeatsForShow({
        showId, seatIds, lockToken
    });

    return res.status(200).json({
        success: true,
        message: "Seats locked successfully",
        data: result // { lockToken, expiresIn }
    });
});