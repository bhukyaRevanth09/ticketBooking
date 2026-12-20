import pool from "../config/db.js";
import asyncHandler from "./asyncHandler.js";

export const verifyTheatreOwnership = asyncHandler(async (req, res, next) => {

    const  theatreId  = req.user.theatredId;
     
    const userId = req.user.id; // use whatever your auth middleware sets

    const [rows] = await pool.query(
        "SELECT id FROM theatre_managers WHERE user_id = ? AND theatre_id = ?", 
        [userId, theatreId]
    );

    if (rows.length === 0) {
        throw new AppError("You do not have access to this theatre", 403);
    }

    next();
});