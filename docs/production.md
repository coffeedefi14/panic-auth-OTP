# Production-ready configuration & secrets guide

This document explains how to configure the service for production, how to manage secrets, and recommended operational practices.

## Environment variables (required in production)

- `NODE_ENV=production`
- `PORT` (optional)
- `MAILGUN_API_KEY` **(required)**
- `MAILGUN_DOMAIN` **(required)** (use a subdomain like `mg.yourdomain.com`)
- `MAILGUN_FROM_ADDRESS` (optional)
- `MAILGUN_BASE_URL` (optional, default `https://api.mailgun.net/v3`)
- `OTP_HASH_SECRET` **(required)** - secret used to HMAC OTPs (rotate periodically)
- `REDIS_URL` **(recommended)** e.g. `redis://:password@host:6379/0`

The service will refuse to start in `NODE_ENV=production` if required secrets are missing.

## Secrets management recommendations

- Use a secrets manager (AWS Secrets Manager, HashiCorp Vault, Azure Key Vault) to store `MAILGUN_API_KEY` and `OTP_HASH_SECRET` and inject them into your runtime environment.
- For GitHub Actions, add secrets under repository settings and reference them in workflows (never store secrets in the repo).
- Rotate `OTP_HASH_SECRET` and `MAILGUN_API_KEY` regularly. When rotating `OTP_HASH_SECRET` consider allowing verification with previous secret for a short overlap window to avoid invalidating in-flight OTPs.

## Running with Redis in production

- Use a managed Redis (Elasticache, Memorystore) and enable AUTH with strong password.
- Use TLS if connecting across networks.
- Set `REDIS_URL` to include password: `redis://:password@host:6379/0`

## Docker / containerization

- Build images with CI pipeline and push to a private registry/GitHub Container Registry.
- Do not bake secrets into images. Pass secrets via environment variables at runtime (or mounted files from secret stores).
- Use healthchecks and readiness probes in orchestrator (Kubernetes liveness/readiness endpoints point at `/health`).

## Logs, monitoring, and alerts

- Centralize logs (CloudWatch/Datadog/ELK) and include structured JSON logs (the service uses simple JSON logging).
- Monitor OTP failure rate, deliverability (Mailgun webhooks), and rate-limited events.
- Alert on sudden drops in deliverability or spikes in invalid OTPs (possible abuse).

## Mailgun best practices

- Use a dedicated subdomain for sending (e.g., `mg.example.com`).
- Configure SPF and DKIM records in GoDaddy as provided by Mailgun (see `docs/GoDaddy-DNS.md`).
- Configure webhooks for bounces and complaints and process them to suppress addresses that bounce frequently.

## CI/CD and secrets in GitHub Actions

- Store `MAILGUN_API_KEY`, `OTP_HASH_SECRET`, and `REDIS_URL` in GitHub secrets.
- Example snippet to use secrets:

```yaml
env:
  MAILGUN_API_KEY: ${{ secrets.MAILGUN_API_KEY }}
  OTP_HASH_SECRET: ${{ secrets.OTP_HASH_SECRET }}
  REDIS_URL: ${{ secrets.REDIS_URL }}
```

## Frontend

- Located in `/frontend` folder.
- Static HTML + JS page for login and OTP experience.
- Interacts with backend endpoints:
  - `/otp/request` → standard OTP
  - `/otp/request-llm` → cinematic LLM OTP (only if `GOOGLE_GENAI_API_KEY` is set)
  - `/otp/verify` → verify OTP

## LLM OTP (Optional)

- Only enabled if `GOOGLE_GENAI_API_KEY` exists in environment.
- Provides action-movie style panic messages with OTP embedded.
- Subject and body vary every time, enhancing urgency.
- Recommended for production only if you want a cinematic experience.
