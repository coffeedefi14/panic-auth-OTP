# GoDaddy DNS Setup for Mailgun

This file describes the typical DNS entries you'll add in GoDaddy DNS manager for Mailgun sending domain (recommended: use a subdomain like `mg.yourdomain.com`).

1. **Add TXT (SPF)**
- Name: `@` or the sending domain host (see Mailgun)
- Value: `v=spf1 include:mailgun.org ~all`

2. **Add CNAME (DKIM)**
Mailgun will provide 2-3 CNAME records. Example:
- Name: `k1._domainkey.mg` → Value: `k1._domainkey.mailgun.org`

3. **MX** (optional for inbound)
- Name: `mg` or `@` (as required)
- Points to: `mxa.mailgun.org`, `mxb.mailgun.org` (if using Mailgun inbound)

After adding records, verify the domain in Mailgun dashboard and wait for DNS propagation (minutes to hours).
