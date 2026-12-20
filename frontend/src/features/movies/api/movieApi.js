import apiClient from "../../../service/apiClient";

const movieApi = {

    // Get all movies
    getAllMovies: async () => {
        const response = await apiClient.get("/movies");

        return response.data;
    },


    // Get movie by ID
    getMovieById: async (movieId) => {
        const response = await apiClient.get(
            `/movies/${movieId}`
        );

        return response.data;
    },





};

export default movieApi;