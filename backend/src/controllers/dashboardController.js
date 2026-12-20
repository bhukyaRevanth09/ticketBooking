import asyncHandler from "../middleware/asyncHandler.js";
import dashboardService
    from "../service/dashboardService.js";

export const getDashboardStats = asyncHandler(
    async (req, res) => {

        const stats =
            await dashboardService.getDashboardStats();

        return res.status(200).json({
            success: true,
            data: stats
        });
    }
);