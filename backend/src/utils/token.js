import jwt from "jsonwebtoken";
import { generateJti } from "./Id.js";

export const generateAccessToken = (data) => {


    const payload = {
        id: data.id,
        email: data.email,
        role: data.role,
        theatredId:data.theatredId,
        permissions: data.permissions,
        tokenType: "access"
    };

    return jwt.sign(
        payload,
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: "4h" }
    );
};

export const generateRefreshToken = (data) => {


    const payload = {
        id: data.id,
        jti:data.jti,
        familyId:data.familyId,
        tokenType: "refresh"
    };

    return jwt.sign(
        payload,
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );
};