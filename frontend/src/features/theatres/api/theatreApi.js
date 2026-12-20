import apiClient from "../../../service/apiClient";

// Only the endpoints that exist in publicRouter (all GET, no login needed).
// Admin create / update calls do not belong here: keep them in adminApi.

const theatreApi = {

    // GET /theatres
    getAllTheatres: async () => {
        const response = await apiClient.get("/theatres");
        return response.data;
    },
    // get theatres show by movie name in 
  getTheatresByMovie: async (movieId) => {
    const response = await apiClient.get(`/movies/${movieId}/theatres`);
 
    return response.data;   
},

    // GET /theatres/:theatreId
    getTheatreById: async (theatreId) => {
        const response = await apiClient.get(`/theatres/${theatreId}`);
        return response.data;
    },

    // GET /theatres/:theatreId/screens
    getScreensByTheatreId: async (theatreId) => {
        const response = await apiClient.get(
            `/theatres/${theatreId}/screens`
        );

        return response.data;
    },

    // GET /theatres/:theatreId/screens/:screenId
    getScreenById: async (theatreId, screenId) => {
        const response = await apiClient.get(
            `/theatres/${theatreId}/screens/${screenId}`
        );

        return response.data;
    },

    // GET /theatres/:theatreId/shows  (movies + show timings, next 14 days)
    getShowsByTheatreId: async (theatreId) => {
        const response = await apiClient.get(
            `/theatres/${theatreId}/shows`
        );
         

        return response.data;
    },

};

export default theatreApi;