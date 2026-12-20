import theatreManagerService from "../service/theatreManagerService.js";
import asyncHandler from "../middleware/asyncHandler.js";



// create Manager
export const createTheaterManager = asyncHandler(async (req, res) => {

    const {
        name,
        email,
        theatreId
    } = req.body;

    const result =
        await theatreManagerService.createManagerInvitation({
            name,
            email,
            theatreId,
            createdBy: req.user.id
        });

    return res.status(201).json({
        success: true,
        message: "Theatre manager invitation sent successfully",
        data: result
    });
});


// accept Link

export const acceptManagerInvitation = asyncHandler(async (req, res) => {

    const {
        token,
        password
    } = req?.body
   


    const result =
        await theatreManagerService.acceptManagerInvitation({
            token,
            password
        });

    return res.status(200).json({
        success: true,
        message: "Manager invitation accepted successfully",
        data: result
    });
});



// GET ALL MANAGER 
export const getAllManagers = asyncHandler(async (req, res) => {


    const managers = await theatreManagerService.getAllManagers();

    return res.status(200).json({
        success: true,
        data: managers
    });
});


// GET MANAGER BY ID C:manager
export const getManagerById = asyncHandler(async (req, res) => {

    const { managerId } = req.params;


    const result =
        await theatreManagerService.getManagerById(
            managerId
        );


    return res.status(200).json({
        success: true,
        message: "Theatre manager fetched successfully",
        data: result
    });
});



// UPDATE MANAGER c:manager
export const updateManager = asyncHandler(async (req, res) => {

    const { managerId } = req.params;

    const {
        name,
        email,
        status
    } = req.body;


    const result =
        await theatreManagerService.updateManager(
            managerId,
            {
                name,
                email,
                status
            }
        );


    return res.status(200).json({
        success: true,
        message: "Theatre manager updated successfully",
        data: result
    });
});



// ASSIGN / CHANGE THEATREmanager
export const updateManagerTheatre = asyncHandler(async (req, res) => {

    const { managerId } = req.params;

    const { theatreId } = req.body;


    const result =
        await theatreManagerService.updateManagerTheatre(
            managerId,
            theatreId
        );


    return res.status(200).json({
        success: true,
        message: "Manager theatre updated successfully",
        data: result
    });
});


// DEACTIVATE MANAGER c:admin
export const deactivateManager = asyncHandler(async (req, res) => {

    const { managerId } = req.params;


    const result =
        await theatreManagerService.deactivateManager(
            managerId
        );


    return res.status(200).json({
        success: true,
        message: "Theatre manager deactivated successfully",
        data: result
    });
});

// ACTIVATION manager C:admin
export const activateManager = asyncHandler(
    async (req, res) => {

        const { managerId } = req.params;

        await theatreManagerService.activateManager(managerId);

        return res.status(200).json({
            success: true,
            message: "Theatre manager activated successfully"
        });
    }
);

// theatre assigned to manager
export const assignTheatreToManager = asyncHandler(async (req, res) => {
    const { managerId } = req.params;
    const { theatreId } = req.body;
    
 
    if (!theatreId) {
        throw new ApiError(400, "theatreId is required");   // use your error class
    }
 
    const result = await theatreManagerService.assignTheatreToManager({
        managerId: Number(managerId),
        theatreId: Number(theatreId),
    });
 
    return res.status(200).json({
        success: true,
        message: "Theatre assigned to manager successfully",
        data: result,
    });
});








