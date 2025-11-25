import fetch from "node-fetch";
import cfg from "../config";

type MailgunConfig = {
  apiKey: string;
  domain: string;
  baseUrl: string;
  fromAddress: string;
  mock?: boolean;
};

export class MailgunAdapter {
  config: MailgunConfig;
  constructor(config: MailgunConfig) {
    this.config = config;
    if (cfg.requireMailgun && this.config.mock) {
      // In production, mock must be false
      throw new Error("MAILGUN_MOCK cannot be true in production");
    }
  }

  async sendOtp(email: string, otp: string): Promise<boolean> {
    if (this.config.mock) {
      console.log(`[mock mailgun] send to ${email}: OTP=${otp}`);
      return true;
    }

    const url = `${this.config.baseUrl}/${this.config.domain}/messages`;
    const body = new URLSearchParams();
    body.append("from", this.config.fromAddress);
    body.append("to", email);
    body.append("subject", "Your verification code");
    body.append(
      "text",
      `Your verification code is: ${otp}. It expires in ${cfg.otpExpirySeconds} seconds.`
    );

    const auth = Buffer.from(`api:${this.config.apiKey}`).toString("base64");
    const res = await fetch(url, {
      method: "POST",
      body: body as any,
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`mailgun_error:${res.status}:${txt}`);
    }
    return true;
  }

  async sendEmail(email: string, subject: string, body: string) {
    if (this.config.mock) {
      console.log(
        `[mock mailgun] send to ${email}\nSubject: ${subject}\nBody: ${body}`
      );
      return true;
    }

    const url = `${this.config.baseUrl}/${this.config.domain}/messages`;
    const form = new URLSearchParams();
    form.append("from", this.config.fromAddress);
    form.append("to", email);
    form.append("subject", subject);
    form.append("text", body);

    const auth = Buffer.from(`api:${this.config.apiKey}`).toString("base64");
    const res = await fetch(url, {
      method: "POST",
      body: form as any,
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Mailgun error ${res.status}: ${txt}`);
    }

    return true;
  }
}
