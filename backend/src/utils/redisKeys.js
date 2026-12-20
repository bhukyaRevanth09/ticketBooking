export const redisKeys = {
    otpResend: (email) => `rate-limit:otp-resend:${email}`
};