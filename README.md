# OTP Mailgun GoDaddy Service

Production-minded OTP email microservice skeleton using Mailgun + GoDaddy DNS.

## Features

- OTP delivery via **Mailgun** with GoDaddy-managed DNS.
- Supports **Redis** or in-memory store for OTPs.
- Optional **LLM-generated cinematic OTP messages** via Google GenAI.
- Minimal **frontend** for cinematic OTP experience.

## OTP Request

- Standard route: `/otp/request`
  - Automatically uses **LLM OTP** if `GOOGLE_GENAI_API_KEY` is set.
  - Otherwise sends standard static OTP.

## OTP Verify

- Standard route: `/otp/verify`
  - Verifies OTP and returns success/failure.

## Test Frontend Experience

- Dark-red panic screen with countdown (30 seconds).
- User clicks **"Send Login Code"** → triggers backend `/otp/request`.
- Email received with dynamic action-movie style OTP message.
- User types OTP → verified via `/otp/verify`.

Frontend is served from `/frontend` folder.

## Production Notes

- Ensure `NODE_ENV=production` and set required env vars:
  - `MAILGUN_API_KEY`, `MAILGUN_DOMAIN`, `OTP_HASH_SECRET`
  - Optional: `REDIS_URL` for persistence and rate-limiting
  - Optional: `GOOGLE_GENAI_API_KEY` to enable cinematic LLM OTP messages
- `MAILGUN_MOCK=false` in production to send real emails.

See `docs/production.md` for detailed instructions.

![Demo](docs/assets/demo.gif)
