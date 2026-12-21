// src/features/admin/api/adminApi.js
import apiClient from "../../../service/apiClient";

const adminApi = {

    getDashboardStats: async () => {
        const response = await apiClient.get(
            "/admin/dashboard-stats"
        );

        return response.data;
    },

    // ---------- MANAGERS ----------

    createManager: async (data) => {
        const response = await apiClient.post(
            "/admin/theatre-manager",
            data
        );

        return response.data;
    },

    getAllManagers: async () => {
        const response = await apiClient.get(
            "/admin/managers"
        );

        return response.data;
    },

    getManagerById: async (managerId) => {
        const response = await apiClient.get(
            `/admin/managers/${managerId}`
        );

        return response.data;
    },

    deactivateManager: async (managerId) => {
        const response = await apiClient.patch(
            `/admin/manager/${managerId}/deactivation`
        );

        return response.data;
    },

    activateManager: async (managerId) => {
        const response = await apiClient.patch(
            `/admin/manager/${managerId}/activation`
        );

        return response.data;
    },

    assignTheatreToManager: async (managerId, theatreId) => {
        const response = await apiClient.patch(
            `/admin/managers/${managerId}/theatre`,
            { theatreId }
        );

        return response.data;
    },

    // ---------- THEATRES ----------

    createTheatre: async (data) => {
        const response = await apiClient.post(
            "/admin/theatres",
            data
        );

        return response.data;
    },

    getAllTheatres: async () => {
        const response = await apiClient.get(
            "/admin/theatres"
        );

        return response.data;
    },

    getTheatreById: async (theatreId) => {
        const response = await apiClient.get(
            `/admin/theatres/${theatreId}`
        );

        return response.data;
    },

    updateTheatre: async (theatreId, data) => {
        const response = await apiClient.patch(
            `/admin/theatres/${theatreId}`,
            data
        );

        return response.data;
    },

    updateTheatreStatus: async (theatreId, status) => {
        const response = await apiClient.patch(
            `/admin/theatres/${theatreId}/status`,
            { status }
        );

        return response.data;
    },

    // ---------- SHOWS ----------

    // One day of shows, filtered + paginated.
    // params: date (YYYY-MM-DD), theatreId, movieId, status, bookingStatus, search, page, limit
    // returns: { success, data: [...shows], pagination: { page, limit, total, totalPages } }
    getAllShows: async (params) => {
        const response = await apiClient.get(
            "/admin/shows",
            { params }
        );

        return response.data;
    },

    // Theatre panel: every theatre with its show counts for one day
    // params: date, search
    // returns: { success, data: { theatres: [...], totals: { total_shows, open_shows } } }
    getShowTheatres: async (params) => {
        const response = await apiClient.get(
            "/admin/shows/theatres",
            { params }
        );

        return response.data;
    },

    // Movie filter: movies that have shows on a day
    // params: date, theatreId
    getShowMovies: async (params) => {
        const response = await apiClient.get(
            "/admin/shows/movies",
            { params }
        );

        return response.data;
    },

    getShowById: async (showId) => {
        const response = await apiClient.get(
            `/admin/shows/${showId}`
        );

        return response.data;
    },

    // cancel / restore a show: status = "cancelled" | "scheduled"
    updateShowStatus: async (showId, status) => {
        const response = await apiClient.patch(
            `/admin/shows/${showId}/status`,
            { status }
        );

        return response.data;
    },

    // open / close booking of ONE show: bookingStatus = "open" | "closed"
    updateShowBookingStatus: async (showId, bookingStatus) => {
        const response = await apiClient.patch(
            `/admin/shows/${showId}/booking-status`,
            { booking_status: bookingStatus }
        );

        return response.data;
    },

    // Bulk open / close booking for a theatre and / or a movie (optionally one date)
    // payload: { booking_status, theatre_id?, movie_id?, date? }
    updateBookingStatusBulk: async (payload) => {
        const response = await apiClient.patch(
            "/admin/shows/booking-status",
            payload
        );

        return response.data;
    },

    // Old bulk route (all shows of a movie). The Shows page no longer uses it.
    updateMovieBookingStatus: async (movieId, bookingStatus, theatreId = null) => {
        const response = await apiClient.patch(
            `/admin/shows/movies/${movieId}/booking-status`,
            {
                booking_status: bookingStatus,
                theatre_id: theatreId
            }
        );

        return response.data;
    },

    // ---------- USERS ----------

    getAllUsers: async (page = 1, limit = 10) => {
        const response = await apiClient.get("/admin/users", {
            params: {
                page,
                limit
            }
        });

        return response.data;
    },

    getUserById: async (userId) => {
        const response = await apiClient.get(
            `/admin/users/${userId}`
        );

        return response.data;
    },

    suspendUser: async (userId) => {
        const response = await apiClient.patch(
            `/admin/users/${userId}/suspend`
        );

        return response.data;
    },

    activateUser: async (userId) => {
        const response = await apiClient.patch(
            `/admin/users/${userId}/activate`
        );

        return response.data;
    },

    // ---------- MOVIES ----------

    createMovie: async (data) => {
        const response = await apiClient.post(
            "/admin/movies",
            data
        );

        return response.data;
    },

    getAllMovies: async () => {
        const response = await apiClient.get(
            "/admin/movies"
        );

        return response.data;
    },

    getMovieById: async (movieId) => {
        const response = await apiClient.get(
            `/admin/movies/${movieId}`
        );

        return response.data;
    },

    updateMovie: async (movieId, data) => {
        const response = await apiClient.patch(
            `/admin/movies/${movieId}`,
            data
        );

        return response.data;
    },

    updateMovieStatus: async (id, payload) => {
        const { data } = await apiClient.patch(
            `/admin/movies/${id}/status`,
            payload
        );

        return data;
    },

    deleteMovie: async (movieId) => {
        const response = await apiClient.delete(
            `/admin/movies/${movieId}`
        );

        return response.data;
    },

        // BOOKING REPORTS

    
    getReportSummary: async (params = {}) => {
        const response = await apiClient.get("/admin/report/summary", { params });
        return response.data;
    },

    getTheatreReports: async () => {
        const response = await apiClient.get("/admin/report/theatres");
        return response.data;
    },

  
    getShowReports: async (params = {}) => {
        const response = await apiClient.get("/admin/report/shows", { params });
        return response.data;
    }

};

export default adminApi;