# Hibi — Offline-First Daily Habit PWA

A lightweight, strictly offline Progressive Web App built with React, TypeScript, and Tailwind CSS using a calm Material 3-inspired mobile-first interface.

## Features

- **5 Dedicated Sections (Fixed Bottom Navigation)**:
  - **Japanese Study**: Session timer (stopwatch & countdown), grouped session log with optional manual entry, daily streak tracker, and the built-in **Kotobashi 3000** offline Turkish ↔ Japanese flashcard studio (3,000 words across 30 decks, 4-rating SRS with sleep-safe card/queue persistence, Speed Quiz, TR–JP Bridge Lab, 3000-word dictionary with Kanji Network, and Anki/CSV/JSON backup & export).
  - **Reading**: Session timer (stopwatch & countdown), grouped session log with optional manual entry, and daily streak tracker.
  - **Drawing**: Daily consistency tracker focused on the daily drawing streak ("Have you drawn today?"), one-tap daily check-in, history calendar, and a collapsible optional session timer.
  - **Journaling**: Minimal daily check-in toggle, current/best/total streak stats, and a monthly history calendar (no text editor).
  - **Voice Training**: Session timer (stopwatch & countdown) with one-tap practice tags and optional notes, an offline local-only live pitch monitor (YIN Hz/note detector, scrolling trace, target bands, and reference tone generator), English/Türkçe/日本語 read-aloud practice passages, grouped session log, and daily streak tracker.
- **Today Summary & Daily Targets**: Tap the date in the top bar for a unified 5-habit overview, weekly study totals, and a 30-day activity heatmap; set optional per-habit daily time goals on timed tabs.
- **Accurate Background & Sleep Timers**: Persists `Date.now()` start and target epoch timestamps in `localStorage` and recalculates immediately on render, `visibilitychange`, `focus`, and `pageshow`.
- **100% Offline & Local**: All icons, assets, and the 3,000-word Kotobashi dataset are bundled locally with a Web App Manifest (`manifest.json`), full JSON Backup & Restore, and a build-generated cache-first Service Worker (`sw.js`) with a one-tap update refresh banner.
- **Themes & Mobile Performance**: 6 curated Light & AMOLED Dark Material 3 palettes (Sage, Trans Flag, Sakura, Matcha, Midnight, Sunset) with no `backdrop-filter` blurs, no heavy animations, and isolated timer ticks.

## Development & Production Build

```bash
npm install
npm run dev      # Local development server
npm run lint     # Run oxlint
npm run build    # Type-check and build offline-ready dist/ bundle with precached sw.js
npm run preview  # Serve production build locally
```

## Installing on Android

Serve the built `dist/` folder over HTTPS (or `localhost` via USB port forwarding) and choose **Install app** / **Add to Home screen** in Chrome or another PWA-capable browser. Once opened once, all assets are cached locally for full offline use.
