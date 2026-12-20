import { transporter } from "./email.js"


const APP_NAME =process.env.APP_NAME; // TODO: replace with your actual app/brand name
const BRAND_COLOR = "#2563eb";
const SUPPORT_EMAIL = process.env.EMAIL_USER || "support@yourapp.com";

export const sendTheaterManagerInvitationEmail = async (data) => {

const {
    name,
    email,
    invitationLink,
    theatreName,
    expiresInHours
} = data




    const mailOptions = {
        from: `"${APP_NAME}" <${process.env.EMAIL_USER}>`,

        to: email,

        subject: `You're invited to manage ${theatreName} on ${APP_NAME}`,

        // Plain-text fallback — many clients and spam filters expect this alongside HTML
        text: `Hello ${name},

You've been invited to become a Theatre Manager for ${theatreName} on ${APP_NAME}.

Accept your invitation and set up your account password using the link below. This link expires in ${expiresInHours} hours.

${invitationLink}

If you did not expect this invitation, you can safely ignore this email — no account will be created without your action.

Regards,
The ${APP_NAME} Team`,

        html: `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                <title>Theatre Manager Invitation</title>
            </head>
            <body style="margin:0; padding:0; background-color:#f4f4f7; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">

                <!-- Preheader: shows as inbox preview text, hidden in the email body -->
                <div style="display:none; font-size:1px; color:#fefefe; line-height:1px; max-height:0; max-width:0; opacity:0; overflow:hidden; mso-hide:all;">
                    You've been invited to manage ${theatreName}. This invite expires in ${expiresInHours} hours.
                </div>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f7; padding:32px 16px;">
                    <tr>
                        <td align="center">
                            <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%; background-color:#ffffff; border-radius:10px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.08);">

                                <!-- Header -->
                                <tr>
                                    <td style="background-color:${BRAND_COLOR}; padding:24px 32px;">
                                        <span style="color:#ffffff; font-size:20px; font-weight:600;">${APP_NAME}</span>
                                    </td>
                                </tr>

                                <!-- Body -->
                                <tr>
                                    <td style="padding:32px;">
                                        <h1 style="margin:0 0 16px; font-size:20px; color:#111827;">You're invited to become a Theatre Manager</h1>

                                        <p style="margin:0 0 16px; font-size:15px; line-height:1.6; color:#374151;">
                                            Hello ${name},
                                        </p>

                                        <p style="margin:0 0 16px; font-size:15px; line-height:1.6; color:#374151;">
                                            You've been invited to manage <strong>${theatreName}</strong> on ${APP_NAME}. As a Theatre Manager, you'll be able to set up showtimes, screens, and seating for your theatre.
                                        </p>

                                        <p style="margin:0 0 24px; font-size:15px; line-height:1.6; color:#374151;">
                                            Accept your invitation below to create your account password.
                                        </p>

                                        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
                                            <tr>
                                                <td style="border-radius:6px; background-color:${BRAND_COLOR};">
                                                    <a href="${invitationLink}"
                                                       style="display:inline-block; padding:14px 28px; font-size:15px; font-weight:600; color:#ffffff; text-decoration:none;">
                                                        Accept invitation
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>

                                        <p style="margin:0 0 20px; font-size:13px; line-height:1.6; color:#6b7280;">
                                            Or copy and paste this link into your browser:<br />
                                            <a href="${invitationLink}" style="color:${BRAND_COLOR}; word-break:break-all;">${invitationLink}</a>
                                        </p>

                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef3c7; border-radius:6px; margin:0 0 20px;">
                                            <tr>
                                                <td style="padding:12px 16px; font-size:13px; line-height:1.5; color:#92400e;">
                                                    This invitation link expires in <strong>${expiresInHours} hours</strong>.
                                                </td>
                                            </tr>
                                        </table>

                                        <p style="margin:0; font-size:13px; line-height:1.6; color:#9ca3af;">
                                            If you did not expect this invitation, you can safely ignore this email — no account will be created without your action.
                                        </p>
                                    </td>
                                </tr>

                                <!-- Footer -->
                                <tr>
                                    <td style="padding:20px 32px; background-color:#f9fafb; border-top:1px solid #e5e7eb;">
                                        <p style="margin:0 0 6px; font-size:12px; color:#9ca3af;">
                                            Need help? Contact us at <a href="mailto:${SUPPORT_EMAIL}" style="color:${BRAND_COLOR}; text-decoration:none;">${SUPPORT_EMAIL}</a>
                                        </p>
                                        <p style="margin:0; font-size:12px; color:#9ca3af;">
                                            &copy; ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.
                                        </p>
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    };

    const info = await transporter.sendMail(mailOptions);
         
    return {
        messageId: info.messageId
    };
};