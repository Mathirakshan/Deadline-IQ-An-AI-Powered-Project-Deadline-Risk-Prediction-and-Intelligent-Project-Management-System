import crypto from "crypto";
import bcrypt from "bcryptjs";

/**
 * @description Generates a cryptographically secure 6-digit OTP.
 * Uses Node.js built-in `crypto.randomInt` for true randomness —
 * NOT Math.random() which is NOT cryptographically secure.
 * @returns {string} Zero-padded 6-digit string e.g. "048291"
 */
const generateOTP = () => {
  // randomInt(100000, 1000000) produces integers in range [100000, 999999]
  const otp = crypto.randomInt(100000, 1000000);
  return otp.toString();
};

/**
 * @description Hashes an OTP using bcrypt with 10 salt rounds.
 * The hash is safe to store in the database.
 * @param {string} otp - Plain text 6-digit OTP.
 * @returns {Promise<string>} bcrypt hash of the OTP.
 */
const hashOTP = async (otp) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(otp, salt);
};

/**
 * @description Compares a plain-text OTP against a stored bcrypt hash.
 * @param {string} otp - Plain text OTP provided by user.
 * @param {string} hash - Stored bcrypt hash from database.
 * @returns {Promise<boolean>} True if OTP matches hash.
 */
const verifyOTP = async (otp, hash) => {
  return bcrypt.compare(otp, hash);
};

export { generateOTP, hashOTP, verifyOTP };
