
import screenRepository from "../respositories/screenRepository.js";
import theaterRepository from "../respositories/theaterRepository.js";
import AppError from "../errors/AppError.js";


class screenService {

    // CREATE SCREEN
    async createScreen(data) {

        const {
            theatreId,
            name,
            screen_type,
            projection_format,
            projection_technology,
            sound_system,
            total_seats
        } = data;


        // Theatre ID validation
        if (!theatreId) {
            throw new AppError(
                "Theatre ID is required",
                400,
                "THEATRE_ID_REQUIRED"
            );
        }


        // Screen name validation
        if (
            typeof name !== "string" ||
            !name.trim()
        ) {
            throw new AppError(
                "Screen name is required",
                400,
                "SCREEN_NAME_REQUIRED"
            );
        }


        // Screen type validation
        const allowedScreenTypes = [
            "standard",
            "imax",
            "4dx",
            "screenx"
        ];

        if (!screen_type) {
            throw new AppError(
                "Screen type is required",
                400,
                "SCREEN_TYPE_REQUIRED"
            );
        }

        if (!allowedScreenTypes.includes(screen_type)) {
            throw new AppError(
                "Invalid screen type",
                400,
                "INVALID_SCREEN_TYPE"
            );
        }


        // Projection format validation
        const allowedProjectionFormats = [
            "2d",
            "3d"
        ];

        if (!projection_format) {
            throw new AppError(
                "Projection format is required",
                400,
                "PROJECTION_FORMAT_REQUIRED"
            );
        }

        if (!allowedProjectionFormats.includes(projection_format)) {
            throw new AppError(
                "Invalid projection format",
                400,
                "INVALID_PROJECTION_FORMAT"
            );
        }


        // Projection technology validation
        const allowedProjectionTechnologies = [
            "digital",
            "laser",
            "imax_laser"
        ];

        if (!projection_technology) {
            throw new AppError(
                "Projection technology is required",
                400,
                "PROJECTION_TECHNOLOGY_REQUIRED"
            );
        }

        if (
            !allowedProjectionTechnologies.includes(
                projection_technology
            )
        ) {
            throw new AppError(
                "Invalid projection technology",
                400,
                "INVALID_PROJECTION_TECHNOLOGY"
            );
        }


        // Total seats validation
        if (
            total_seats === undefined ||
            total_seats === null ||
            total_seats === ""
        ) {
            throw new AppError(
                "Total seats is required",
                400,
                "TOTAL_SEATS_REQUIRED"
            );
        }

        const capacity = Number(total_seats);

        if (
            !Number.isSafeInteger(capacity) ||
            capacity <= 0
        ) {
            throw new AppError(
                "Total seats must be a positive integer",
                400,
                "INVALID_TOTAL_SEATS"
            );
        }


        // Theatre existence
        const theatre =
            await theaterRepository.findTheaterwithId(
                theatreId
            );

        if (!theatre) {
            throw new AppError(
                "Theatre not found",
                404,
                "THEATRE_NOT_FOUND"
            );
        }


        // Theatre status
        if (theatre.status !== "active") {
            throw new AppError(
                "Cannot create screen in an inactive theatre",
                409,
                "THEATRE_INACTIVE"
            );
        }


        // Duplicate screen name check
        const existingScreen =
            await screenRepository.findScreenByName(
                theatreId,
                name.trim()
            );

        if (existingScreen) {
            throw new AppError(
                "Screen name already exists in this theatre",
                409,
                "SCREEN_NAME_ALREADY_EXISTS"
            );
        }


        // Create screen
        const screen =
            await screenRepository.createScreen({
                theatreId,
                name: name.trim(),
                screen_type,
                projection_format,
                projection_technology,
                sound_system:
                    typeof sound_system === "string"
                        ? sound_system.trim() || null
                        : null,
                total_seats: capacity
            });

        return screen;
    }



    // GET ALL SCREENS
    async getScreensByTheatreId(theatreId) {

        if (!theatreId) {
            throw new AppError(
                "Theatre ID is required",
                400,
                "THEATRE_ID_REQUIRED"
            );
        }

        const theatreExists =
            await theaterRepository.findTheaterwithId(
                theatreId
            );

        if (!theatreExists) {
            throw new AppError(
                "Theatre not found",
                404,
                "THEATRE_NOT_FOUND"
            );
        }

        return await screenRepository.findScreensByTheatreId(
            theatreId
        );
    }



    // GET SINGLE SCREEN
    async getScreenById(theatreId, screenId) {

        if (!theatreId || !screenId) {
            throw new AppError(
                "Theatre ID and Screen ID are required",
                400,
                "SCREEN_IDENTIFIERS_REQUIRED"
            );
        }

        const screen =
            await screenRepository.findScreenById(
                theatreId,
                screenId
            );

        if (!screen) {
            throw new AppError(
                "Screen not found",
                404,
                "SCREEN_NOT_FOUND"
            );
        }

        return screen;
    }



    // UPDATE SCREEN
    async updateScreen(theatreId, screenId, data) {

        if (!theatreId || !screenId) {
            throw new AppError(
                "Theatre ID and Screen ID are required",
                400,
                "SCREEN_IDENTIFIERS_REQUIRED"
            );
        }


        // Check screen existence
        const screen =
            await screenRepository.findScreenById(
                theatreId,
                screenId
            );

        if (!screen) {
            throw new AppError(
                "Screen not found",
                404,
                "SCREEN_NOT_FOUND"
            );
        }


        // Retain existing values if fields are not supplied
        const name =
            data.name ?? screen.name;

        const screen_type =
            data.screen_type ?? screen.screen_type;

        const projection_format =
            data.projection_format ?? screen.projection_format;

        const projection_technology =
            data.projection_technology ??
            screen.projection_technology;

        const sound_system =
            data.sound_system !== undefined
                ? data.sound_system
                : screen.sound_system;

        const total_seats =
            data.total_seats ?? screen.total_seats;


        // Screen name validation
        if (
            typeof name !== "string" ||
            !name.trim()
        ) {
            throw new AppError(
                "Screen name is required",
                400,
                "SCREEN_NAME_REQUIRED"
            );
        }


        // Screen type validation
        const allowedScreenTypes = [
            "standard",
            "imax",
            "4dx",
            "screenx"
        ];

        if (!allowedScreenTypes.includes(screen_type)) {
            throw new AppError(
                "Invalid screen type",
                400,
                "INVALID_SCREEN_TYPE"
            );
        }


        // Projection format validation
        const allowedProjectionFormats = [
            "2d",
            "3d"
        ];

        if (!allowedProjectionFormats.includes(projection_format)) {
            throw new AppError(
                "Invalid projection format",
                400,
                "INVALID_PROJECTION_FORMAT"
            );
        }


        // Projection technology validation
        const allowedProjectionTechnologies = [
            "digital",
            "laser",
            "imax_laser"
        ];

        if (
            !allowedProjectionTechnologies.includes(
                projection_technology
            )
        ) {
            throw new AppError(
                "Invalid projection technology",
                400,
                "INVALID_PROJECTION_TECHNOLOGY"
            );
        }


        // Sound system validation
        if (
            sound_system !== null &&
            typeof sound_system !== "string"
        ) {
            throw new AppError(
                "Invalid sound system",
                400,
                "INVALID_SOUND_SYSTEM"
            );
        }


        // Capacity validation
        if (
            total_seats === null ||
            total_seats === ""
        ) {
            throw new AppError(
                "Total seats must be a positive integer",
                400,
                "INVALID_TOTAL_SEATS"
            );
        }

        const capacity = Number(total_seats);

        if (
            !Number.isSafeInteger(capacity) ||
            capacity <= 0
        ) {
            throw new AppError(
                "Total seats must be a positive integer",
                400,
                "INVALID_TOTAL_SEATS"
            );
        }


        // Update screen and manage seat capacity
        await screenRepository.updateScreenAndReduceSeats(
            theatreId,
            screenId,
            {
                name: name.trim(),
                screen_type,
                projection_format,
                projection_technology,
                sound_system:
                    typeof sound_system === "string"
                        ? sound_system.trim() || null
                        : sound_system,
                total_seats: capacity
            }
        );


        // Return updated screen
        return await screenRepository.findScreenById(
            theatreId,
            screenId
        );
    }



    // UPDATE SCREEN STATUS
    async updateScreenStatus(
        theatreId,
        screenId,
        status
    ) {

        if (!theatreId || !screenId) {
            throw new AppError(
                "Theatre ID and Screen ID are required",
                400,
                "SCREEN_IDENTIFIERS_REQUIRED"
            );
        }

        if (!["active", "inactive"].includes(status)) {
            throw new AppError(
                "Status must be active or inactive",
                400,
                "INVALID_SCREEN_STATUS"
            );
        }

        const screen =
            await screenRepository.findScreenById(
                theatreId,
                screenId
            );

        if (!screen) {
            throw new AppError(
                "Screen not found",
                404,
                "SCREEN_NOT_FOUND"
            );
        }

        await screenRepository.updateScreenStatus(
            theatreId,
            screenId,
            status
        );

        return await screenRepository.findScreenById(
            theatreId,
            screenId
        );
    }



  

}


export default new screenService();
