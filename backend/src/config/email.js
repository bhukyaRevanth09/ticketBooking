
import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

/**
 * Escapes HTML special characters so untrusted values (like a user-supplied
 * email address) can be safely interpolated into the HTML email template.
 */
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));

/**
 * Sends a one-time password (OTP) verification email to the given address.
 *
 * @param {string} email - Recipient's email address.
 * @param {string|number} otp - The one-time password to send.
 * @returns {Promise<object>} The result returned by nodemailer's sendMail.
 * @throws {Error} If `email` or `otp` is missing, or if sending the email fails.
 */
export  const sendOtpEmail = async (email, otp) => {
  if (!email || !otp) {
    throw new Error("sendOtpEmail: 'email' and 'otp' are both required.");
  }
 
  const appName = process.env.APP_NAME || "Our App";
  const safeEmail = escapeHtml(email);
  const safeOtp = escapeHtml(String(otp));

  const mailOptions = {
    from: {
      name: appName,
      address: process.env.EMAIL_USER,
    },
    to: email,
    subject: `${otp} is your ${appName} verification code`,
    text: `Your ${appName} verification code is ${otp}. It expires in 5 minutes. If you didn't request this, you can safely ignore this email.`,
    html: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f4; padding:48px 0; font-family:'Helvetica Neue', Arial, sans-serif;">
        <tr>
          <td align="center">
            <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background-color:#ffffff; border-radius:14px; overflow:hidden; box-shadow:0 4px 24px rgba(15,23,42,0.08);">
              <tr>
                <td style="background-color:#0f172a; padding:36px 40px 32px; text-align:center;">
                  <p style="margin:0 0 6px; font-size:11px; letter-spacing:2.5px; text-transform:uppercase; color:#f59e0b; font-weight:600;">Secure Verification</p>
                  <h1 style="margin:0; font-size:22px; color:#ffffff; font-weight:600; letter-spacing:0.3px;">${appName}</h1>
                </td>
              </tr>
              <tr>
                <td style="padding:40px 40px 32px; text-align:center;">
                  <h2 style="margin:0 0 10px; font-size:19px; color:#0f172a; font-weight:600;">Your verification code</h2>
                  <p style="margin:0 0 28px; font-size:14px; line-height:1.6; color:#64748b;">
                    Enter this code to verify <strong style="color:#334155;">${safeEmail}</strong>.
                  </p>

                  <table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto 20px;">
                    <tr>
                      <td style="padding:20px 36px; background-color:#f8fafc; border:1px solid #e2e8f0; border-top:3px solid #f59e0b; border-radius:10px;">
                        <span style="font-size:36px; font-weight:700; letter-spacing:10px; color:#0f172a; font-family:'Courier New', monospace;">${safeOtp}</span>
                      </td>
                    </tr>
                  </table>

                  <p style="margin:0 0 28px;">
                    <span style="display:inline-block; padding:6px 14px; background-color:#fef3c7; color:#92400e; font-size:12px; font-weight:600; border-radius:999px;">⏱ Expires in 5 minutes</span>
                  </p>

                  <p style="margin:0; font-size:13px; line-height:1.6; color:#94a3b8;">
                    Didn't request this code? You can safely ignore this email — your account is still secure.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding:22px 40px; background-color:#f8fafc; border-top:1px solid #eef1f5; text-align:center;">
                  <p style="margin:0; font-size:12px; color:#94a3b8;">🔒 Sent securely by ${appName} · This is an automated message</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `,
  };

  try {
    return  transporter.sendMail(mailOptions);
  } catch (error) {

  throw new AppError(
    "Email and OTP are required",
    400,
    "OTP_EMAIL_REQUIRED"
);
  }
};

