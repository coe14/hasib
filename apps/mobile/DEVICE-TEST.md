# HASIB on Samsung SM-A556E

Use [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve) for a private HTTPS address. The API listens only on the PC's loopback interface. Serve terminates HTTPS and forwards to port 3000. Use a trusted tailnet with access limited to your test devices. Keep PostgreSQL private. Use disposable test data only.

## Start the test environment

1. Connect the PC and phone to the same trusted Wi-Fi for Metro. Install Tailscale on both, sign in to the same tailnet, and use [Expo Go for Android SDK 54](https://expo.dev/go?device=true&platform=android&sdkVersion=54).
2. With the local PostgreSQL service running, add a new, unique `HASIB_DEVICE_PASSWORD` (14+ characters, at most 72 bytes) in the **ignored root .env**. Keep the existing local `DATABASE_URL`. Never put either value in an Expo variable.
3. From the repository root start `pnpm --filter @hasib/api device`. If pnpm is unavailable, use `npx pnpm@10.28.0 --filter @hasib/api device`. Wait for “Device API ready”. Leave this terminal open. The launcher creates a disposable schema in local hasib, a random JWT signing key, one ordinary account and one task. The main application tables are untouched.
4. In a second terminal run `tailscale serve http://127.0.0.1:3000`. Follow any HTTPS setup prompt. Keep it running. On the Samsung open the printed HTTPS address followed by `/api/health`. Expect `{"ok":true,"service":"hasib-api"}`. Stop here if it fails. Check Tailscale connectivity and access rules before troubleshooting Expo.
5. In **apps/mobile/.env.local** set `EXPO_PUBLIC_API_URL=https://YOUR-PRINTED-HOST/api`. Replace the entire host with the actual Serve hostname. This is public bundle configuration. Do not append /health or use localhost on the phone. Changing the base address clears the previous stored session.
6. In a third terminal run `pnpm --filter @hasib/mobile start --clear` and scan the QR code with Expo Go. Allow Metro on the trusted private network if prompted. The QR code loads the app, while the HTTPS URL connects it to the API.

## Check on the phone

- Sign in as `device@example.invalid` with the disposable password. Check English, Amharic and Arabic, including RTL layout.
- Complete the one task in Goals, then refresh twice. Today should show 25 points total. No reward amount comes from the phone.
- In Sadaqah, make a draft and pledge for each of Mosque, Charity and Family. Check that an HTTP link is rejected. Submit a test link such as `https://example.invalid/receipt/mosque`. Expect receipt submitted, with no verification button or payment. Finish each record before leaving the session.
- Force-stop Expo Go in Android settings. Reopen the same project with the same server and URL. Confirm the account and points return. After 16 minutes from login, refresh again to exercise rotation. Sign out and force-stop once more. Reopening should require login.
- Stop Metro, Serve and the API with Ctrl+C. Normal API shutdown discards the test schema. A forced process kill can leave a random hasib_device_ schema. Remove the temporary password from the ignored root file when finished.

## Automated HTTPS check

Run `pnpm --filter @hasib/api test:https` with Node 22.14+, OpenSSL 3+ on PATH and the generated Prisma Client. No device password or tunnel is needed. The check uses an ephemeral loopback TLS server and certificate trusted only by its test child. It checks health, CORS, protected routes, the mobile client and real PostgreSQL. SecureStore is simulated. No TLS validation is disabled.

The launcher explicitly sets WEB_ORIGIN to http://localhost:5173 for browser preflight. Other browser origins receive no allow-origin header. Native Expo Go uses bearer tokens and needs no CORS exception. The existing app reflects browser origins if WEB_ORIGIN is absent, so keep an explicit allowlist when hosting it elsewhere. The health endpoint reports application liveness only. The reverse proxy may share the existing rate limit across clients. Keep this setup for one device at a time.
