# Contact form SMS verification setup

The contact form uses the Cloudflare Worker endpoints `POST /send-otp` and `POST /verify-otp`. The SMS provider is MeliPayamak BaseServiceNumber.

## Required Worker secrets

Set these values in the Cloudflare secret store; never commit credentials or put them in `wrangler.jsonc`:

```sh
npx wrangler secret put MELI_USERNAME
npx wrangler secret put MELI_PASSWORD
npx wrangler secret put MELI_BODY_ID
npx wrangler secret put OTP_SECRET
```

Use an `OTP_SECRET` with at least 32 characters. The provider template/body ID must be configured in the MeliPayamak account and must accept the code as its template text parameter.

## API contract

- `POST /send-otp`, JSON `{"phone":"..." }`: returns `{"ok":true,"expiresIn":120,"resendIn":60}`.
- `POST /verify-otp`, JSON `{"phone":"...","code":"123456"}`: returns `{"ok":true}` after one-time verification.

Persian and Arabic digits are normalized; spaces, hyphens and parentheses are removed; `+98`, `0098`, and `98` prefixes are normalized to `0`. Only `^09[0-9]{9}$` is accepted. Codes are six digits, expire after 120 seconds, and are stored only as SHA-256 of `code + normalized phone + OTP_SECRET`. A code can be attempted three times and is deleted after successful verification. Resends have a 60-second cooldown, with limits of five per phone per UTC day and eight per IP per UTC hour. The Worker stores hashed phone/IP rate-limit keys, not raw phone/IP values.

## Activation order

1. Back up and confirm the target D1 database.
2. Apply migrations `0004_role_based_access_control.sql` and `0005_contact_otp.sql` in order.
3. Add the four Worker secrets above.
4. Deploy the Worker and serve the Persian and English static pages with the shared `assets/js/site.js`.
5. Send a real test SMS from a controlled phone and verify expiry, resend, daily/hourly limits, and the one-time flow before enabling the contact form publicly.

This repository change does not apply migrations, set secrets, or deploy the Worker.
