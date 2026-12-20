import apiClient from "../../../service/apiClient";

const seatApi = {
    // Seat map for a show. params can carry { lockToken } so the user's
    // own held seats stay selectable when they come back to this page.
    getSeatsForShow: async (showId, params = {}) => {
        const response = await apiClient.get(`/shows/${showId}/seats`, {
            params,
        });

        return response.data.data;
    },

    // Hold the chosen seats for a few minutes.
    // Returns { lockToken, expiresIn }. A 409 means someone else got a seat.
    lockSeats: async (showId, { seatIds, lockToken }) => {
        const response = await apiClient.post(`/shows/${showId}/seats/lock`, {
            seatIds,
            lockToken,
        });

        return response.data.data;
    },
};

export default seatApi;