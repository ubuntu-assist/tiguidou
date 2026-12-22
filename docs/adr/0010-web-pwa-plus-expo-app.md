# ADR-0010 — Web PWA for acquisition, Expo Android app for daily practice

- Status: Accepted
- Date: 2026-12-20

## Context
Acquisition happens through WhatsApp links: an app-store install at that moment loses most people. Daily oral
practice needs reliable microphone handling, audio sessions, offline packs and push reminders, which a native app
does better on Android.

## Decision
- **Next.js PWA** (`apps/web`): landing, diagnostic, reports, share pages, payments, partner dashboard. Works alone.
- **Expo React Native app** (`apps/mobile`) from milestone M9 (v1.x, after the MVP): oral sessions (LiveKit RN SDK), practice, offline packs
  (SQLite), push. Same domain types, same BFF API, same tokens (NativeWind).
- Android first; iOS only if Canadian-diaspora demand justifies it.

## Consequences
- The BFF API is versioned from the start (the app can lag behind the web).
- `@mobile` scenarios automated with Maestro.
