import bcrypt from "bcrypt";
import AppError from  '../errors/AppError.js';
import crypto from "crypto";


const SALT_ROUNDS = 10;

export const dataHash = async (data) => {
    if (!data) {
        throw new AppError(
            "Data to hash is required",
            400,
            "HASH_DATA_REQUIRED"
        );
    }

    return bcrypt.hash(String(data), SALT_ROUNDS);
};



export const CompareHash = async (data, hashedData) => {

    // Validate inputs
    if (!data || (typeof data !== "string" && typeof data !== "number")) {
        throw new AppError(
            "Data must be a string or number",
            400,
            "COMPARE_DATA_INVALID"
        );
    }

    if (!hashedData || typeof hashedData !== "string") {
        throw new AppError(
            "Hashed data is required",
            400,
            "HASHED_DATA_REQUIRED"
        );
    }

    // Compare (returns true / false)
    try {
        return await bcrypt.compare(String(data), hashedData);

    } catch (error) {
        // bcrypt itself failed (corrupted hash, internal error)
        throw new AppError(
            "Failed to compare data",
            500,
            "COMPARE_FAILED"
        );
    }
};



export const tokenHash = (token) => {
    if (!token) {
        throw new Error("Token is required");
    }

    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};