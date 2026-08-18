# Newsodaya — mobile

Expo (SDK 57, New Architecture) for Android and iOS. Shares types, the API
client and the design tokens with the web app.

```bash
pnpm --filter @newsodaya/mobile dev      # Expo dev server
pnpm --filter @newsodaya/mobile android  # needs a device or emulator
```

The API must be reachable from the device. On an Android emulator `localhost`
is the emulator itself — use `10.0.2.2`, which is what the `development` EAS
profile sets:

```
EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/v1
```

`EXPO_PUBLIC_*` values are inlined into the JS bundle. Never put a secret in one.

## Verified

`expo export` bundles clean for both platforms (Android 3.2MB, iOS 2.9MB Hermes),
and typecheck and lint pass. **Runtime behaviour has not been verified** — that
needs a device or emulator, which this environment does not have.

## Notes

- Tokens come from `@newsodaya/ui-tokens/native`, the same TS source the web CSS
  is generated from. React Native has no CSS custom properties, so the theme is
  a plain object resolved per render — a `StyleSheet.create` at module scope
  would not follow the OS appearance setting.
- Session tokens live in **SecureStore**, not AsyncStorage: the Keychain on iOS
  and EncryptedSharedPreferences on Android, so a rooted device or a filesystem
  backup does not surrender a 30-day refresh token.
- The client sends `X-Client: app`, which makes the API return the refresh token
  in the response body rather than setting a cookie.
- Five tabs is the ceiling, not a target — Devanagari labels are wider than
  Latin and a sixth ellipsises on a 360px screen.

## Still to come

Push (FCM), offline bookmarks, the Public Report composer with camera upload,
AdMob banners, and OTA updates via EAS Update.
