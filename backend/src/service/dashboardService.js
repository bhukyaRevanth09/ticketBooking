import dashboarsRepository from "../respositories/dashboarsRepository.js";
class DashboardService {

    async getDashboardStats() {

        const stats =
            await dashboarsRepository.getDashboardStats();

        return {
            totalUsers: Number(stats.totalUsers),
            totalTheatres: Number(stats.totalTheatres),
            totalMovies: Number(stats.totalMovies),
         
        };
    }
}

export default new DashboardService();