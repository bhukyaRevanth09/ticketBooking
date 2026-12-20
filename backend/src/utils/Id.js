import crypto from "crypto";

export const generateJti = () => {
    return crypto.randomUUID();
};