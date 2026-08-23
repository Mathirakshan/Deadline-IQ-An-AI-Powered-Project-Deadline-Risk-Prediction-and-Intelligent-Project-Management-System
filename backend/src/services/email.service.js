import nodemailer from "nodemailer";

/**
 * @description Creates and returns a configured Nodemailer transporter.
 * All credentials are sourced from environment variables — never hardcoded.
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: parseInt(process.env.SMTP_PORT) === 465, // true for port 465 (SSL), false for 587 (TLS)
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });
};

/**
 * @description Sends an email verification OTP to a newly registered user.
 * @param {string} to - Recipient email address.
 * @param {string} name - Recipient's display name.
 * @param {string} otp - Plain-text 6-digit OTP (used only in email body, never logged).
 */
const sendVerificationEmail = async (to, name, otp) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: process.env.SMTP_FROM || `"DeadlineIQ" <${process.env.SMTP_USER}>`,
    to,
    subject: "Verify your DeadlineIQ account",
    html: `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Verify Your DeadlineIQ Account</title>
      </head>
      <body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:40px 16px;">
          <tr>
            <td align="center">
              <table width="560" cellpadding="0" cellspacing="0" style="background:#1e293b;border-radius:16px;border:1px solid #334155;overflow:hidden;max-width:560px;width:100%;">
                <!-- Header -->
                <tr>
                  <td style="background:linear-gradient(135deg,#2563eb 0%,#7c3aed 100%);padding:36px 40px;text-align:center;">
                    <div style="font-size:28px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">
                      &#9711; DeadlineIQ
                    </div>
                    <div style="color:rgba(255,255,255,0.75);font-size:13px;margin-top:6px;letter-spacing:1px;text-transform:uppercase;">
                      Email Verification
                    </div>
                  </td>
                </tr>
                <!-- Body -->
                <tr>
                  <td style="padding:40px;">
                    <p style="color:#94a3b8;font-size:15px;margin:0 0 8px 0;">Hello <strong style="color:#e2e8f0;">${name}</strong>,</p>
                    <p style="color:#94a3b8;font-size:15px;margin:0 0 32px 0;">
                      Thank you for creating your DeadlineIQ account. To complete your registration, please use the verification code below:
                    </p>

                    <!-- OTP Box -->
                    <div style="background:#0f172a;border:2px solid #3b82f6;border-radius:12px;padding:28px;text-align:center;margin-bottom:32px;">
                      <div style="color:#64748b;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;margin-bottom:16px;">
                        Your Verification Code
                      </div>
                      <div style="font-size:44px;font-weight:900;letter-spacing:12px;color:#60a5fa;font-family:'Courier New',monospace;">
                        ${otp}
                      </div>
                      <div style="color:#64748b;font-size:12px;margin-top:16px;">
                        &#9203; This code expires in <strong style="color:#f59e0b;">10 minutes</strong>
                      </div>
                    </div>

                    <p style="color:#64748b;font-size:13px;margin:0 0 8px 0;">
                      Enter this code on the DeadlineIQ verification page to activate your account.
                    </p>
                    <p style="color:#475569;font-size:12px;margin:24px 0 0 0;padding-top:24px;border-top:1px solid #334155;">
                      If you did not create a DeadlineIQ account, you can safely ignore this email. 
                      This code will expire automatically.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background:#0f172a;padding:20px 40px;text-align:center;border-top:1px solid #1e293b;">
                    <p style="color:#475569;font-size:12px;margin:0;">
                      &copy; ${new Date().getFullYear()} DeadlineIQ &mdash; AI-Powered Project Management
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
    text: `Hello ${name},\n\nYour DeadlineIQ verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you did not create this account, please ignore this email.\n\nRegards,\nDeadlineIQ Team`,
  };

  await transporter.sendMail(mailOptions);
};

/**
 * @description Sends a password reset OTP email.
 * @param {string} to - Recipient email address.
 * @param {string} name - Recipient's display name.
 * @param {string} otp - Plain-text 6-digit OTP (used only in email body, never logged).
 */
const sendPasswordResetEmail = async (to, name, otp) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: process.env.SMTP_FROM || `"DeadlineIQ" <${process.env.SMTP_USER}>`,
    to,
    subject: "Reset your DeadlineIQ password",
    html: `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Reset Your DeadlineIQ Password</title>
      </head>
      <body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:40px 16px;">
          <tr>
            <td align="center">
              <table width="560" cellpadding="0" cellspacing="0" style="background:#1e293b;border-radius:16px;border:1px solid #334155;overflow:hidden;max-width:560px;width:100%;">
                <!-- Header -->
                <tr>
                  <td style="background:linear-gradient(135deg,#dc2626 0%,#7c3aed 100%);padding:36px 40px;text-align:center;">
                    <div style="font-size:28px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">
                      &#9711; DeadlineIQ
                    </div>
                    <div style="color:rgba(255,255,255,0.75);font-size:13px;margin-top:6px;letter-spacing:1px;text-transform:uppercase;">
                      Password Reset
                    </div>
                  </td>
                </tr>
                <!-- Body -->
                <tr>
                  <td style="padding:40px;">
                    <p style="color:#94a3b8;font-size:15px;margin:0 0 8px 0;">Hello <strong style="color:#e2e8f0;">${name}</strong>,</p>
                    <p style="color:#94a3b8;font-size:15px;margin:0 0 32px 0;">
                      We received a request to reset the password for your DeadlineIQ account. 
                      Use the code below to proceed:
                    </p>

                    <!-- OTP Box -->
                    <div style="background:#0f172a;border:2px solid #ef4444;border-radius:12px;padding:28px;text-align:center;margin-bottom:32px;">
                      <div style="color:#64748b;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;margin-bottom:16px;">
                        Password Reset Code
                      </div>
                      <div style="font-size:44px;font-weight:900;letter-spacing:12px;color:#f87171;font-family:'Courier New',monospace;">
                        ${otp}
                      </div>
                      <div style="color:#64748b;font-size:12px;margin-top:16px;">
                        &#9203; This code expires in <strong style="color:#f59e0b;">10 minutes</strong>
                      </div>
                    </div>

                    <p style="color:#64748b;font-size:13px;margin:0 0 8px 0;">
                      Enter this code on the password reset page to create a new password.
                    </p>
                    <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:8px;padding:14px;margin-top:24px;">
                      <p style="color:#f87171;font-size:12px;margin:0;">
                        &#9888; If you did not request a password reset, please ignore this email. 
                        Your password will remain unchanged and this code will expire automatically.
                      </p>
                    </div>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background:#0f172a;padding:20px 40px;text-align:center;border-top:1px solid #1e293b;">
                    <p style="color:#475569;font-size:12px;margin:0;">
                      &copy; ${new Date().getFullYear()} DeadlineIQ &mdash; AI-Powered Project Management
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
    text: `Hello ${name},\n\nYour DeadlineIQ password reset code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you did not request a password reset, please ignore this email.\n\nRegards,\nDeadlineIQ Team`,
  };

  await transporter.sendMail(mailOptions);
};

export { sendVerificationEmail, sendPasswordResetEmail };
