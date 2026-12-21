// src/features/manager/api/managerApi.js

import apiClient from "../../../service/apiClient";

const managerApi = {

    
    // MANAGER INVITATION
    

    acceptManagerInvitation: async (data) => {
        const response = await apiClient.post(
            "/manager/accept-manager",
            data
        );

        return response.data;
    },
    updateTheatre: async (theatreId, data) => {
    const response = await apiClient.patch(
        `/manager/theatres/${theatreId}/theatre`,
        data
    );
    return response.data;
},
 

    //  theatre manager 
    getMyTheatre: async () => {
        const response = await apiClient.get(
            "/manager/my-theatre"
        );

        return response.data;
    },
      updateTheatreStatus: async (theatreId, status) => {
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/status`,
            { status }
        );

        return response.data;
    },


    //  Getting Movies 
     getAllMovies: async () => {
        const response = await apiClient.get(
            "/manager/movies"
        );

        return response.data;
    },

    getMovieById: async (movieId) => {
        const response = await apiClient.get(
            `/manager/movies/${movieId}`
        );

        return response.data;
    },


    
    // SCREENS
    

    createScreen: async (theatreId, data) => {
        const response = await apiClient.post(
            `/manager/theatres/${theatreId}/screens`,
            data
        );

        return response.data;
    },

    getScreensByTheatreId: async (theatreId) => {


        const response = await apiClient.get(
            `/manager/theatres/${theatreId}/screens`
        );
         
        return response.data;
    },

    getScreenById: async (theatreId, screenId) => {
        const response = await apiClient.get(
            `/manager/theatres/${theatreId}/screens/${screenId}`
        );

        return response.data;
    },

    updateScreen: async (theatreId, screenId, data) => {
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/screens/${screenId}`,
            data
        );

        return response.data;
    },

    updateScreenStatus: async (theatreId, screenId, status) => {
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/screens/${screenId}/status`,
            { status }
        );

        return response.data;
    },

    deleteScreen: async (theatreId, screenId) => {
        const response = await apiClient.delete(
            `/manager/theatres/${theatreId}/screens/${screenId}`
        );

        return response.data;
    },


    

    
    // SEATS

    createSeat: async (theatreId, screenId, data) => {
        const response = await apiClient.post(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats`,
            data
        );
        return response.data;
    },

    createBulkSeats: async (theatreId, screenId, data) => {
        const response = await apiClient.post(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats/bulk`,
            data
        );
        return response.data;
    },

    getSeatsByScreen: async (theatreId, screenId) => {
        const response = await apiClient.get(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats`
        );
        return response.data;
    },

    getSeatById: async (theatreId, screenId, seatId) => {
        const response = await apiClient.get(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats/${seatId}`
        );
        return response.data;
    },

    // body: { seatType } and/or { gapAfter }
    updateSeat: async (theatreId, screenId, seatId, data) => {
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats/${seatId}`,
            data
        );
        return response.data;
    },

    // body: { fromRow, toRow, seatType }
    updateSeatTypeRange: async (theatreId, screenId, data) => {
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats/type-range`,
            data
        );
        return response.data;
    },

    // body: { number, on }
    setSeatWalkway: async (theatreId, screenId, data) => {
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats/walkway`,
            data
        );
        return response.data;
    },

    updateSeatStatus: async (theatreId, screenId, seatId, status) => {
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats/${seatId}/status`,
            { status }
        );
        return response.data;
    },

    deleteSeat: async (theatreId, screenId, seatId) => {
        const response = await apiClient.delete(
            `/manager/theatres/${theatreId}/screens/${screenId}/seats/${seatId}`
        );
        return response.data;
    },

    
    // SHOWS
    

    createShow: async (theatreId, data) => {
        const response = await apiClient.post(
            `/manager/theatres/${theatreId}/shows`,
            data
        );

        return response.data;
    },

    getAllShows: async (theatreId) => {
        const response = await apiClient.get(
            `/manager/theatres/${theatreId}/shows`
        );

        return response.data;
    },

    getShowById: async (theatreId, showId) => {
        const response = await apiClient.get(
            `/manager/theatres/${theatreId}/shows/${showId}`
        );

        return response.data;
    },

    updateShow: async (theatreId, showId, data) => {
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/shows/${showId}`,
            data
        );

        return response.data;
    },

    updateShowStatus: async (
        theatreId,
        showId,
        status
    ) => {
        
        const response = await apiClient.patch(
            `/manager/theatres/${theatreId}/shows/${showId}/status`,
            { status }
        );

        return response.data;
    },

    // update show booking status [ open / close ] 
  updateShowBookingStatus: async (theatreId, showId, bookingStatus) => {
    const response = await apiClient.patch(
        `/manager/theatres/${theatreId}/shows/${showId}/booking-status`,
        { booking_status: bookingStatus }
    );

    return response.data;
},
       
     


    deleteShow: async (theatreId, showId) => {
        const response = await apiClient.delete(
            `/manager/theatres/${theatreId}/shows/${showId}`
        );

        return response.data;
    },




        // BOOKING REPORTS 

    getReportSummary: async () => {
        const response = await apiClient.get("/manager/report/summary");
        return response.data;
    },

    
    getShowReports: async (params = {}) => {
        const response = await apiClient.get("/manager/report/shows", { params });
        return response.data;
    },
    // booked tickets 
    getShowBookings: async (showId) => {
    const response = await apiClient.get(`/manager/report/shows/${showId}/bookings`);
    return response.data;
},
};

export default managerApi;