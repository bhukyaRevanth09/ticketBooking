import bookingService from "../service/bookingService.js";
import asyncHandler from "../middleware/asyncHandler.js";
import AppError from "../errors/AppError.js";

const toBookingId = (value) => {

    const bookingId = Number(value);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        throw new AppError("Invalid booking id", 400, "VALIDATION_ERROR");
    }

    return bookingId;
};


// POST /bookings
// body: { show_id, seat_ids: [..], lock_token }
export const createBooking = asyncHandler(async (req, res) => {

    const data = await bookingService.createPendingBooking(req.user.id, req.body);

    return res.status(201).json({
        success: true,
        message: "Booking created. Complete the payment to confirm it.",
        data      // { bookingId, totalAmount, holdSeconds }
    });
});


// GET /bookings?tab=upcoming|past|cancelled&page=1&limit=10   (my bookings)
export const getMyBookings = asyncHandler(async (req, res) => {
  

    const result = await bookingService.listMyBookings(
        req.user.id,
        req.query
    );


    return res.status(200).json({
        success: true,
        data: result.bookings,
        pagination: result.pagination
    });
});


// GET /bookings/:bookingId   (only the owner can read it)
export const getBooking = asyncHandler(async (req, res) => {

    const data = await bookingService.getBooking(
        toBookingId(req.params.bookingId),
        req.user.id
    );

    return res.status(200).json({
        success: true,
        data
    });
});


// POST /bookings/:bookingId/cancel
// The user closed the payment window. Releases the seats (MySQL + Redis).
export const cancelBooking = asyncHandler(async (req, res) => {

    const data = await bookingService.cancelPendingBooking(
        toBookingId(req.params.bookingId),
        req.user.id
    );

    return res.status(200).json({
        success: true,
        message: "Payment cancelled. Your seats have been released.",
        data
    });
});