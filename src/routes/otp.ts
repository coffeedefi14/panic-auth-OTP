import { Application, Request, Response } from "express";
import { generateOtp, verifyHashedOtp } from "../services/otpService";
import { MailgunAdapter } from "../services/mailgunAdapter";
import { LlmOtpService } from "../services/llmOtpService";
import cfg from "../config";

type Store = {
  setOtp: (key: string, hashed: string, ttlSeconds: number) => Promise<void>;
  getOtp: (key: string) => Promise<string | null>;
  incrementCounter?: (key: string, ttlSeconds: number) => Promise<number>;
};

export const registerOtpRoutes = (
  app: Application,
  deps: { store: Store; mailer: MailgunAdapter }
) => {
  app.post("/otp/request", async (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "email required" });

    try {
      let otp: string;
      let subject: string;
      let body: string;

      if (process.env.GOOGLE_GENAI_API_KEY) {
        // Use LLM OTP
        const llmService = new LlmOtpService(process.env.GOOGLE_GENAI_API_KEY);
        const result = await llmService.generateMessage({ email });
        otp = result.otp;
        subject = result.subject;
        body = result.body;
      } else {
        // Standard OTP
        otp = generateOtp(cfg.otpLength);
        subject = "Your Login Code";
        body = `Your verification code is ${otp}. It expires in ${cfg.otpExpirySeconds} seconds.`;
      }

      // store OTP hashed
      const hashed = verifyHashedOtp.hash(otp);
      await deps.store.setOtp(`otp:${email}`, hashed, cfg.otpExpirySeconds);

      // send via Mailgun
      await deps.mailer.sendEmail(email, subject, body);

      res.status(200).json({
        success: true,
        message: "otp_sent",
        subject,
        body,
        // Include OTP only in dev/mock mode
        otp:
          process.env.NODE_ENV !== "production" ||
          process.env.MAILGUN_MOCK === "true"
            ? otp
            : undefined,
        expirySeconds: cfg.otpExpirySeconds,
      });
    } catch (err) {
      console.error("OTP request error:", err);
      res.status(502).json({ error: "otp_request_failed" });
    }
  });

  app.post("/otp/verify", async (req: Request, res: Response) => {
    let { email, otp } = req.body || {};
    if (email && typeof email === "string") email = email.trim();
    if (otp && typeof otp === "string") otp = otp.trim();
    if (!email || !otp)
      return res.status(400).json({ error: "email_and_otp_required" });

    const stored = await deps.store.getOtp(`otp:${email}`);
    if (!stored) return res.status(400).json({ error: "no_otp" });

    // Verify the OTP
    // Note: verifyHashedOtp.verify re-hashes the input 'otp' and compares it to 'stored'
    const ok = verifyHashedOtp.verify(otp, stored);

    // console.log("Verification result:", {
    //   email,
    //   otpInput: otp,
    //   storedHash: stored,
    //   isMatch: ok,
    // });

    if (!ok) return res.status(400).json({ error: "invalid_or_expired" });

    // consume OTP
    await deps.store.setOtp(`otp:${email}`, "", 1);

    return res.json({ success: true });
  });

  app.post("/otp/request-llm", async (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "email required" });

    try {
      const llmService = new LlmOtpService(
        process.env.GOOGLE_GENAI_API_KEY || ""
      );
      const { otp, subject, body } = await llmService.generateMessage({
        email,
      });

      // store OTP hashed
      const hashed = verifyHashedOtp.hash(otp);
      await deps.store.setOtp(`otp:${email}`, hashed, cfg.otpExpirySeconds);

      // send via Mailgun
      await deps.mailer.sendEmail(email, subject, body);

      res.json({ success: true, message: "otp_sent" });
    } catch (err) {
      console.error("LLM OTP error:", err);
      res.status(502).json({ error: "llm_otp_failed" });
    }
  });
};
