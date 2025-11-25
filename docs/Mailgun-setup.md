# Mailgun Setup Notes

1. Add domain in Mailgun (use a subdomain, e.g., mg.yourdomain.com).
2. Copy the DNS records Mailgun provides into GoDaddy DNS (see GoDaddy-DNS.md).
3. Note the API key and domain. Configure `.env`:
  - MAILGUN_API_KEY=key-...
  - MAILGUN_DOMAIN=mg.yourdomain.com
  - MAILGUN_FROM_ADDRESS=no-reply@mg.yourdomain.com

For development, set MAILGUN_MOCK=true to avoid real sends.
