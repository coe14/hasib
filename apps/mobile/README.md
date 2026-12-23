# HASIB mobile

See the [Samsung HTTPS and Expo Go checklist](DEVICE-TEST.md) for a private API and disposable test account.

From the workspace root, run `pnpm --filter @hasib/mobile start` and open the project in a compatible Expo SDK 54 client. Today offers a local timer and reflection without signing in.

For account features, set `EXPO_PUBLIC_API_URL` in the ignored `apps/mobile/.env.local` to the device-accessible HTTPS base URL including `/api`. HTTP is allowed only for localhost, 127.0.0.1, [::1] and the Android emulator host 10.0.2.2. Device network policies may still require HTTPS. Restart Expo after changing the address. This value is public in the bundle. Never copy the server's database credentials or JWT secret into mobile configuration.

The app saves the token pair, account email and API address together in Expo SecureStore. It restores the session on startup and rotates credentials once on expiry or a protected request returning 401. A rejected refresh clears the session. Temporary connectivity failures allow a retry. Logout clears local credentials even if server revocation is unavailable. Changing the API address requires signing in again. Rebuild custom native clients to include the SecureStore plugin.

Use the same session to finish a donation. The API returns three recent donation summaries without IDs, so finish a draft or pledge in the current session. The timer does not write focus sessions.

Run `pnpm --filter @hasib/mobile typecheck` and `pnpm --filter @hasib/mobile test` to check the app. The tests mock SecureStore and HTTP. On a device, verify that a cold restart restores a signed-in account, then sign out and restart again to confirm the account stays signed out.
