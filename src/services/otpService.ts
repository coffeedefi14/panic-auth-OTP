import crypto from "crypto";

export const generateOtp = (length = 6): string => {
  const max = 10 ** length;
  const num = Math.floor(Math.random() * max)
    .toString()
    .padStart(length, "0");
  return num;
};

const OTP_SECRET = process.env.OTP_HASH_SECRET || "default-secret";
const HASH_ALGO = "sha256";

export const verifyHashedOtp = {
  hash: (otp: string): string => {
    return crypto.createHmac(HASH_ALGO, OTP_SECRET).update(otp).digest("hex");
  },
  verify: (otp: string, hashed: string): boolean => {
    const h = crypto
      .createHmac(HASH_ALGO, OTP_SECRET)
      .update(otp)
      .digest("hex");
    // constant time compare
    return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(hashed));
  },
};
