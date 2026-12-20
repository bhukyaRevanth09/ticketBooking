import redisClient from "../config/redis.js";
import { redisKeys } from "./redisKeys.js";

const OTP_RESEND_COOLDOWN = 60; // seconds

export const checkOtpResendLimit = async ({ id }) => {

    const key = redisKeys.otpResend(id);

    const isLimited = await redisClient.exists(key);

    if (isLimited) {
        const remainingSeconds = await redisClient.ttl(key);

        return {
            allowed: false,
            remainingSeconds
        };
    }

    await redisClient.set(key, "1", {
        EX: OTP_RESEND_COOLDOWN
    });

    return {
        allowed: true
    };
};