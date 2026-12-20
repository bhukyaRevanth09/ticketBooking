import AppError from "../errors/AppError.js";
import theatreRepository from "../respositories/theaterRepository.js";
import screenRepository from "../respositories/screenRepository.js";

class theatreService {
    //    create theater 
  async createTheater(data) {

    const {
        name,
        phone,
        address,
        city,
        state,
        pincode,
        latitude,
        longitude,
        createdBy
    } = data;


    if (!name || !name.trim()) {
        throw new AppError(
            "Theatre name is required",
            400,
            "THEATRE_NAME_REQUIRED"
        );
    }


    if (!address || !address.trim()) {
        throw new AppError(
            "Address is required",
            400,
            "THEATRE_ADDRESS_REQUIRED"
        );
    }


    if (!city || !city.trim()) {
        throw new AppError(
            "City is required",
            400,
            "THEATRE_CITY_REQUIRED"
        );
    }


    if (!state || !state.trim()) {
        throw new AppError(
            "State is required",
            400,
            "THEATRE_STATE_REQUIRED"
        );
    }


    if (!pincode || !pincode.trim()) {
        throw new AppError(
            "Pincode is required",
            400,
            "THEATRE_PINCODE_REQUIRED"
        );
    }


    if (!/^[0-9]{6}$/.test(pincode)) {
        throw new AppError(
            "Pincode must contain 6 digits",
            400,
            "INVALID_PINCODE"
        );
    }


    if (
        latitude === undefined ||
        latitude === null ||
        latitude === ""
    ) {
        throw new AppError(
            "Latitude is required",
            400,
            "THEATRE_LATITUDE_REQUIRED"
        );
    }


    if (
        longitude === undefined ||
        longitude === null ||
        longitude === ""
    ) {
        throw new AppError(
            "Longitude is required",
            400,
            "THEATRE_LONGITUDE_REQUIRED"
        );
    }


    if (latitude < -90 || latitude > 90) {
        throw new AppError(
            "Invalid latitude",
            400,
            "INVALID_LATITUDE"
        );
    }


    if (longitude < -180 || longitude > 180) {
        throw new AppError(
            "Invalid longitude",
            400,
            "INVALID_LONGITUDE"
        );
    }


    try {

        const theatreId =
            await theatreRepository.createTheater({
                name: name.trim(),
                phone: phone?.trim() || null,
                address: address.trim(),
                city: city.trim(),
                state: state.trim(),
                pincode: pincode.trim(),
                latitude,
                longitude,
                createdBy
            });


        return {
            id: theatreId,
            name: name.trim()
        };

    } catch (error) {

        // MySQL duplicate entry
        if (error.code === "ER_DUP_ENTRY") {

            throw new AppError(
                "A theatre with the same name and address already exists",
                409,
                "THEATRE_ALREADY_EXISTS"
            );
        }

        throw error;
    }
}
     
    // GET ALL THEATRES WITH SCREENS
    async getAllTheatres() {
    

        const theatres =
            await theatreRepository.findAllTheatres()


        for (const theatre of theatres) {

            theatre.screens =
                await screenRepository.findScreensByTheatreId(
                    theatre.id
                );
        }


        return theatres;
    }


    // GET THEATRE BY ID WITH SCREENS
    async getTheatreById(theatreId) {

        if (!theatreId) {
            throw new AppError(
                "Theatre ID is required",
                400,
                "THEATRE_ID_REQUIRED"
            );
        }


        const theatre =
            await theatreRepository.findTheaterwithId(theatreId);


        if (!theatre) {
            throw new AppError(
                "Theatre not found",
                404,
                "THEATRE_NOT_FOUND"
            );
        }


        theatre.screens =
            await screenRepository.findScreensByTheatreId(
                theatreId
            );


        return theatre;
    }


    // UPDATE THEATRE

async updateTheatre(theatreId, data) {
    if (!theatreId) {
        throw new AppError(
            "Theatre ID is required",
            400,
            "THEATRE_ID_REQUIRED"
        );
    }

    const theatre =
        await theatreRepository.findTheaterwithId(theatreId);

    if (!theatre) {
        throw new AppError(
            "Theatre not found",
            404,
            "THEATRE_NOT_FOUND"
        );
    }

    const allowedFields = [
        "name",
        "phone",
        "address",
        "city",
        "state",
        "pincode",
        "latitude",
        "longitude"
    ];

    const updates = {};

    for (const field of allowedFields) {
        if (data[field] !== undefined) {
            updates[field] = data[field];
        }
    }

    if (Object.keys(updates).length === 0) {
        throw new AppError(
            "At least one field is required",
            400,
            "NO_UPDATE_FIELDS"
        );
    }

    // Validate and sanitize provided fields
    for (const field of ["name", "address", "city", "state", "pincode"]) {
        if (updates[field] !== undefined) {
            if (
                updates[field] === null ||
                !String(updates[field]).trim()
            ) {
                throw new AppError(
                    `${field} cannot be empty`,
                    400,
                    "INVALID_" + field.toUpperCase()
                );
            }

            updates[field] = String(updates[field]).trim();
        }
    }

    if (updates.phone !== undefined) {
        updates.phone = updates.phone?.trim() || null;
    }

    if (updates.latitude !== undefined) {
        updates.latitude = updates.latitude ?? null;
    }

    if (updates.longitude !== undefined) {
        updates.longitude = updates.longitude ?? null;
    }

    updates.updatedBy = data.updatedBy;

    await theatreRepository.updateTheatre(
        theatreId,
        updates
    );

    return await theatreRepository.findTheaterwithId(
        theatreId
    );
}


    // UPDATE THEATRE STATUS
 async updateTheatreStatus(theatreId, status) {

        if (!theatreId) {
            throw new AppError(
                "Theatre ID is required",
                400,
                "THEATRE_ID_REQUIRED"
            );
        }


        if (!["active", "inactive"].includes(status)) {
            throw new AppError(
                "Status must be active or inactive",
                400,
                "INVALID_THEATRE_STATUS"
            );
        }


        const theatre =
            await theatreRepository.findTheaterwithId(theatreId);


        if (!theatre) {
            throw new AppError(
                "Theatre not found",
                404,
                "THEATRE_NOT_FOUND"
            );
        }


        await theatreRepository.updateTheatreStatus(
            theatreId,
            status
        );


        return await theatreRepository.findTheaterwithId(
            theatreId
        );
    }

    async getMyTheatre  (managerId)  {
    const theatre = await theatreRepository.findTheatreByManagerId(managerId);

    if (!theatre) {
        throw new Error("No theatre assigned to this manager");
    }

    return theatre;
};






}

export default new theatreService();