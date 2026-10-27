# 0009. Auth: short JWT + rotating opaque refresh token; web BFF, app SecureStore

- **Status:** Accepted
- **Date:** 2026-08-19
- **Commits:** `b564bda`, `c37c1dc`, `d48a426`

## Context

Readers log in on the web and in the app. Tokens must be revocable, and a stolen
refresh token must not grant silent long-term access.

## Decision

- **Access token:** a JWT valid for 15 minutes (`ACCESS_TTL_SECONDS`).
- **Refresh token:** opaque, stored **hashed**, valid for 30 days, rotated on
  every use, with **family-wide reuse detection**. Replaying a token that has
  already been rotated revokes every token in its family.
- Passwords are hashed with argon2.
- **Web:** a server-side BFF. Server Actions set the tokens as httpOnly cookies on
  the web origin, so client JavaScript never sees a token. Forms also work
  without JS.
- **App:** tokens are kept in **SecureStore** (Keychain / EncryptedSharedPreferences),
  not AsyncStorage. The app sends `X-Client: app` so the API returns the refresh
  token in the response body instead of a cookie.

## Alternatives considered

- Long-lived JWTs: cannot be revoked.
- Tokens in `localStorage` or AsyncStorage: exposed to XSS, rooted devices and
  backups.

## Consequences

- 19 end-to-end auth checks, including the reuse-detection case.
- Phone OTP, the recommended primary login in ARCHITECTURE §9, is **not built
  yet** (README "Known gaps").
