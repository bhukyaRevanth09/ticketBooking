import asyncHandler from "../middleware/asyncHandler.js";
import screenService from "../service/screenService.js";




// CREATE SCREEN
export const createScreen = asyncHandler(
    async (req, res) => {
        

        const { theatreId } = req.params;


        const {
            name,
            screen_type,
           projection_format,
           projection_technology,
            sound_system,
            total_seats
        } = req.body;

        const screen =
            await screenService.createScreen({
                theatreId,
                name,
                screen_type,
                 projection_format,
           projection_technology,
                sound_system,
                total_seats
            });

        return res.status(201).json({
            success: true,
            message: "Screen created successfully",
            data: screen
        });
    }
);



// GET ALL SCREENS OF THEATRE
export const getScreensByTheatreId = asyncHandler(
    async (req, res) => {
          
           
        
        const { theatreId } = req.params;
  

        const screens =
            await screenService.getScreensByTheatreId(
                theatreId
            );

    
        return res.status(200).json({
            success: true,
            data: screens
        });
    }
);


// GET SINGLE SCREEN
export const getScreenById = asyncHandler(
    async (req, res) => {

        const {
            theatreId,
            screenId
        } = req.params;


        const screen =
            await screenService.getScreenById(
                theatreId,
                screenId
            );


        return res.status(200).json({
            success: true,
            data: screen
        });
    }
);


// UPDATE SCREEN
export const updateScreen = asyncHandler(
    async (req, res) => {

       

        const {
            theatreId,
            screenId
        } = req.params;

        const screen =
            await screenService.updateScreen(
                theatreId,
                screenId,
                req.body
            );

        return res.status(200).json({
            success: true,
            message: "Screen updated successfully",
            data: screen
        });
    }
);



// UPDATE SCREEN STATUS
export const updateScreenStatus = asyncHandler(
    async (req, res) => {

        const {
            theatreId,
            screenId
        } = req.params;

        const { status } = req.body;


        const screen =
            await screenService.updateScreenStatus(
                theatreId,
                screenId,
                status
            );


        return res.status(200).json({
            success: true,
            message: "Screen status updated successfully",
            data: screen
        });
    }
);

