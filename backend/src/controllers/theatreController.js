import asyncHandler from "../middleware/asyncHandler.js";
import theatreService from "../service/theatreService.js";


// CREATE THEATRE
export const createTheatre = asyncHandler(async (req, res) => {

    const {
        name,
        phone,
        address,
        city,
        state,
        pincode,
        latitude,
        longitude
    } = req.body;

    const theatre = await theatreService.createTheater({
        name,
        phone,
        address,
        city,
        state,
        pincode,
        latitude,
        longitude,
        createdBy: req.user.id
    });

    return res.status(201).json({
        success: true,
        message: "Theatre created successfully",
        data: theatre
    });
});


// GET ALL THEATRES
export const getAllTheatres = asyncHandler(async (req, res) => {
    
   
        const theatres =
            await theatreService.getAllTheatres()


        return res.status(200).json({
            success: true,
            data: theatres
        });
    }
);


// GET THEATRE BY ID
export const getTheatreById = asyncHandler(
    async (req, res) => {

        const { theatreId } = req.params;


        const theatre =
            await theatreService.getTheatreById(
                theatreId
            );


        return res.status(200).json({
            success: true,
            data: theatre
        });
    }
);


// UPDATE THEATRE
export const updateTheatre = asyncHandler(
    async (req, res) => {


        const { theatreId } = req.params;

      
        const theatre =
            await theatreService.updateTheatre(
                theatreId,
                {
                    ...req.body,
                    updatedBy: req.user.id
                }
            );


        return res.status(200).json({
            success: true,
            message: "Theatre updated successfully",
            data: theatre
        });
    }
);


// UPDATE THEATRE STATUS
export const updateTheatreStatus = asyncHandler(
    async (req, res) => {

        const { theatreId } = req.params || req.user.theatredId;
        const { status } = req.body;


        const theatre =
            await theatreService.updateTheatreStatus(
                theatreId,
                status
            );


        return res.status(200).json({
            success: true,
            message: "Theatre status updated successfully",
            data: theatre
        });
    }
);


export const getMyTheatre = asyncHandler(async (req, res) => {

    const theatre = await theatreService.getMyTheatre(req.user.id);

    return res.status(200).json({
        success: true,
        data: theatre
    });
});





 