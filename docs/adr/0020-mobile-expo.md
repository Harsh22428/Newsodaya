# 0020. Mobile: Expo SDK 57, sharing types, client and tokens

- **Status:** Accepted (runtime not yet verified)
- **Date:** 2026-08-19
- **Commit:** `d48a426`

## Context

Android and iOS from one codebase, reusing the web's types, API client and design
tokens. ARCHITECTURE §3.4 compared Flutter and chose Expo, because this is a
content product with web-shaped frontends.

## Decision

- **Expo SDK 57** (React Native, Hermes). Versions are aligned with
  `expo install --check`, because SDK 57 moved all `expo-*` packages onto one
  57.x version line and pins React and React Native.
- Five tabs from the sketch: होम, राशिफल, शॉर्ट खबरें, पब्लिक रिपोर्ट, प्रोफाइल.
  Article, login and bookmarks screens.
- Shares `@newsodaya/types`, `@newsodaya/api-client` and the native design tokens.
- Tokens are kept in SecureStore ([0009](0009-auth-tokens-and-bff.md)).
- `eslint-plugin-react-hooks`: `rules-of-hooks` is an error, `exhaustive-deps` a
  warning, so people are not taught to disable it wholesale.

## Consequences

- Bundles build for Android (3.2 MB) and iOS (2.9 MB). **The app has never run on
  a device or emulator.**
- Web launches first (ARCHITECTURE §9.5). EAS Build, OTA updates and push are not
  set up.
