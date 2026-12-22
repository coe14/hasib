# HASIB mobile

From the workspace root, run `pnpm --filter @hasib/mobile start` and open the project in a compatible Expo SDK 54 client. Today offers a local timer and reflection without signing in.

For account features, set `EXPO_PUBLIC_API_URL` in the ignored `apps/mobile/.env.local` to the device-accessible HTTPS base URL including `/api`. Restart Expo after changing it. This value is public in the bundle. Never copy the server's database credentials or JWT secret into mobile configuration.

The app keeps tokens in memory and rotates them on an expired access token. Restarting the app requires a fresh sign-in. The API returns three recent donation summaries without IDs, so finish a draft or pledge in the current session. The timer does not write focus sessions.

Run `pnpm --filter @hasib/mobile typecheck` to check the app.
