import AppError from "../errors/AppError.js";
import asyncHandler from "./asyncHandler.js";
import managerRepository from "../respositories/managerRepository.js";

const verifyTheatreManager = asyncHandler(async (req, res, next) => {



    const userId = req.user?.id;
    const  theatreId  = req.user?.theatredId;
    


    // 1. Check authenticated user
    if (!userId) {
        throw new AppError(
            "Authenticated user not found",
            401,
            "USER_NOT_AUTHENTICATED"
        );
    }

    // 2. Validate theatre ID
    if (
        !theatreId ||
        !Number.isInteger(Number(theatreId)) ||
        Number(theatreId) <= 0
    ) {
        throw new AppError(
            "Valid theatre ID is required",
            400,
            "INVALID_THEATRE_ID"
        );
    }

    const validTheatreId = Number(theatreId);

    // 3. Check manager assignment
    const assignment =
        await managerRepository.findManagerAssignment(
            userId,
            validTheatreId
        );

    // 4. Manager is not assigned to this theatre
    if (!assignment) {
        throw new AppError(
            "You are not assigned to this theatre",
            403,
            "THEATRE_ACCESS_DENIED"
        );
    }

    // 5. Store assignment in request
    req.theatreManager = assignment;

    next();
});

export default verifyTheatreManager;