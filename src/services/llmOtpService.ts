import cfg from "../config";
import { generateOtp, verifyHashedOtp } from "./otpService";
import { GoogleGenAIClient } from "googlegenai";

type LlmOtpOptions = {
  email: string;
  otpLength?: number;
};

export class LlmOtpService {
  client: GoogleGenAIClient;

  constructor(apiKey: string) {
    if (!apiKey) throw new Error("GOOGLE_GENAI_API_KEY is required");
    this.client = new GoogleGenAIClient({ apiKey });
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
Keep it under 6 words and high urgency.
`;

    const bodyPrompt = `
You are a breathless action movie sidekick.
The user has 60 seconds to enter the code before 'the mainframe melts.'
Embed the OTP [${otp}] naturally into a panic-stricken, cinematic message.
Keep it short, urgent, and immersive.
`;

    const [subjectResp, bodyResp] = await Promise.all([
      this.client.generate({
        model: "google-2.5-flash",
        prompt: subjectPrompt,
        maxOutputTokens: 12,
      }),
      this.client.generate({
        model: "google-2.5-flash",
        prompt: bodyPrompt,
        maxOutputTokens: 120,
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
