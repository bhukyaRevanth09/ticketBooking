// src/features/booking/api/bookingApi.js
import apiClient from "../../../service/apiClient";

const bookingApi = {

    // Step 1: server creates a PENDING booking (checks the seat lock, calculates the price)
    // returns: { success, data: { bookingId, totalAmount, holdSeconds } }
    createBooking: async ({ showId, seatIds, lockToken }) => {
        const response = await apiClient.post(
            "/bookings",
            {
                show_id: showId,
                seat_ids: seatIds,
                lock_token: lockToken
            }
        );

        return response.data;
    },

    // My bookings list
    // params: { tab: "upcoming" | "past" | "cancelled", page, limit }
    // returns: { success, data: [...bookings], pagination }
    getMyBookings: async (params) => {
        const response = await apiClient.get(
            "/bookings",
            { params }
        );

        return response.data;
    },

    // Confirmation page
    getBooking: async (bookingId) => {
        const response = await apiClient.get(
            `/bookings/${bookingId}`
        );

        return response.data;
    },

    // The user closed the payment window: release the seats (MySQL + Redis)
    cancelBooking: async (bookingId) => {
        const response = await apiClient.post(
            `/bookings/${bookingId}/cancel`
        );

        return response.data;
    },

    // Step 2: server creates the Razorpay order
    // returns: { success, data: { orderId, amount, currency, keyId } }
    createOrder: async (bookingId) => {
        const response = await apiClient.post(
            "/payments/create-order",
            { bookingId }
        );

        return response.data;
    },

    // Step 3: after checkout succeeds
    // payload: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
    verifyPayment: async (payload) => {
        const response = await apiClient.post(
            "/payments/verify",
            payload
        );

        return response.data;
    }
};

export default bookingApi;