import cfg from "../config";
import { generateOtp, verifyHashedOtp } from "./otpService";
import { GoogleGenAI } from "@google/genai";

type LlmOtpOptions = {
  email: string;
  otpLength?: number;
};

export class LlmOtpService {
  client: GoogleGenAI;

  constructor(apiKey: string) {
    if (!apiKey) throw new Error("GOOGLE_GENAI_API_KEY is required");
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateMessage({
    email,
    otpLength = 6,
  }: LlmOtpOptions): Promise<{ otp: string; subject: string; body: string }> {
    const otp = generateOtp(otpLength);

    // Prompt for subject
    const subjectPrompt = `
You are a breathless action movie sidekick. 
Create a short, cinematic, panic-stricken email subject line for an urgent OTP message. 
Keep it under 6 words and high urgency. The subject line should NOT be considered spam. 
`;

    const bodyPrompt = `
The user has ${cfg.otpExpirySeconds} seconds to enter the code before 'the mainframe melts.'
Embed the OTP [${otp}] naturally into a panic-stricken, cinematic message.
Keep it short, urgent, and immersive. Use otp as is, do not convert it to number.
`;

    const [subjectResp, bodyResp] = await Promise.all([
      this.client.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: subjectPrompt,
        config: { maxOutputTokens: 12 },
      }),
      this.client.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: bodyPrompt,
        config: { maxOutputTokens: 100 },
      }),
    ]);

    const subject = subjectResp.text?.trim() || "THEY ARE AT THE DOOR.";
    const body = bodyResp.text?.trim() || `Quick! Enter ${otp} NOW!`;

    return { otp, subject, body };
  }

  // Optional helper to generate + send via Mailgun
  async generateAndSend(email: string, mailer: any): Promise<void> {
    const { otp, subject, body } = await this.generateMessage({ email });
    const hashed = verifyHashedOtp.hash(otp);
    await mailer.store.setOtp(`otp:${email}`, hashed, cfg.otpExpirySeconds);
    await mailer.sendEmail(email, subject, body);
  }
}
