import dotenv from "dotenv";

dotenv.config();

type Config = {
  nodeEnv: string;
  port: number;
  mailgunApiKey: string;
  mailgunDomain: string;
  mailgunFromAddress: string;
  mailgunBaseUrl: string;
  mailgunMock: boolean;
  otpExpirySeconds: number;
  otpLength: number;
  redisUrl?: string;
  requireMailgun: boolean;
  otpHashSecret: string;
};

const NODE_ENV = process.env.NODE_ENV || "development";

const cfg: Config = {
  nodeEnv: NODE_ENV,
  port: Number(process.env.PORT || 3000),
  mailgunApiKey: process.env.MAILGUN_API_KEY || "",
  mailgunDomain: process.env.MAILGUN_DOMAIN || "",
  mailgunFromAddress:
    process.env.MAILGUN_FROM_ADDRESS ||
    `no-reply@${process.env.MAILGUN_DOMAIN || "example.com"}`,
  mailgunBaseUrl: process.env.MAILGUN_BASE_URL || "https://api.mailgun.net/v3",
  mailgunMock: (process.env.MAILGUN_MOCK || "true") === "true",
  otpExpirySeconds: Number(process.env.OTP_EXPIRY_SECONDS),
  otpLength: Number(process.env.OTP_LENGTH),
  redisUrl: process.env.REDIS_URL,
  requireMailgun: NODE_ENV === "testing" || NODE_ENV === "production",
  otpHashSecret: process.env.OTP_HASH_SECRET || "default-secret",
};

// Basic validation for production environment
if (cfg.requireMailgun) {
  const missing = [];
  if (!cfg.mailgunApiKey) missing.push("MAILGUN_API_KEY");
  if (!cfg.mailgunDomain) missing.push("MAILGUN_DOMAIN");
  if (!cfg.otpHashSecret) missing.push("OTP_HASH_SECRET");
  if (missing.length) {
    throw new Error(
      `Missing required env vars in production: ${missing.join(", ")}`
    );
  }
}

export default cfg;
