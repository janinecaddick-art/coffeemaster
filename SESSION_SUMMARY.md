# CoffeeMaster — Build Session Summary
**Date:** 2026-04-05

---

## What Was Built

A React Native (Expo) Android app for tracking espresso brewing sessions on a Sage Bambino with a manual grinder.

---

## Tech Stack

| Choice | Reason |
|--------|--------|
| React Native + Expo | Easiest Android setup for a beginner, no Android Studio needed |
| Expo Go | Run on a real device by scanning a QR code — no APK build required |
| TypeScript | Already scaffolded by Expo; kept for type safety |
| expo-file-system (v19 "next" API) | Stores sessions as `.json` + `.md` files on the device |
| expo-image-picker | Camera and gallery photo access |

---

## App Structure

```
app/
  _layout.tsx          Root Stack navigator (espresso-brown dark theme)
  (tabs)/
    _layout.tsx        Replaced default tab bar with plain Stack
    index.tsx          Home screen — sessions grouped by bean
  new-session.tsx      Form to log a new brew
  view-session.tsx     Session detail + markdown viewer + delete
utils/
  storage.ts           Save/load/delete sessions; markdown generation
```

---

## Data Model

Each session is saved as two files on the device:
- `{id}.json` — used by the app
- `{id}.md` — human-readable markdown

```typescript
interface Session {
  id: string;             // timestamp, used as filename
  date: string;           // "YYYY-MM-DD"
  beanName: string;
  beanWeight: string;     // grams
  waterWeight: string;    // grams
  grindSetting: string;
  isPerfectGrind: boolean;
  tampPressure: string;   // "Light" | "Medium" | "Firm"
  extractionTime: string; // seconds
  tastingNotes: string;
  problems: string[];     // checklist of issues encountered
  photoPath?: string;     // permanent URI after copy from camera
}
```

---

## Features Implemented

### Home Screen
- Sessions grouped by bean name under section headers
- Each header shows session count and `⭐ Perfect grind — setting X` if one exists
- Individual session rows show date, grind, extraction time, brew ratio, tamp pressure, and a tasting notes preview
- Floating `+ New Session` button

### New Session Form
- All fields: bean name, bean/water weight, grind setting, tamp pressure, extraction time, tasting notes, photo (camera or gallery)
- **Perfect grind toggle** — marks a session as the dialled-in setting for that bean
- **Problems checklist** — 10 common espresso issues as toggleable chips:
  - No extraction, Too slow, Too fast, Too watery, No crema, Thin crema, Bitter, Sour / acidic, Channelling, Uneven extraction

### Smart Bean Recognition
When you type a bean name that already has sessions saved:

1. **Hint banner** appears below the bean name field showing:
   - Session count
   - Whether a perfect grind has been found (and which setting)
   - `▼ Show previous brew settings` — expands to show every prior session with its full settings and any problems noted in red

2. **Alert popups** fire once per bean name:
   - **⭐ Perfect Grind Found** — offers to load grind setting, tamp pressure, extraction time, and weights from the perfect session. Also lists any past problematic sessions with their settings.
   - **⚠️ Known Problems** — fires when there are problematic sessions but no perfect grind yet. Shows each session's brew settings alongside the problems logged.

### Session Detail View
- Photo (if taken)
- Bean info: weights and brew ratio
- Grind & extraction: setting, tamp, time (grind setting highlighted in gold)
- Tasting notes
- Problems as red chips
- `▼ View Markdown File` — expands to show the raw `.md` content
- Delete button

---

## Key Technical Issues Solved

### expo-file-system v19 API migration
The old string-URI API (`getInfoAsync`, `writeAsStringAsync`, etc.) was deprecated and throwing errors. Migrated to the new class-based API:

```typescript
// Old (broken)
await FileSystem.getInfoAsync(path)
await FileSystem.writeAsStringAsync(path, content)

// New (fixed)
import { Directory, File, Paths } from 'expo-file-system';
new Directory(Paths.document, 'sessions').exists
new File(Paths.document, 'sessions', id + '.json').write(content)
new File(Paths.document, 'sessions', id + '.json').textSync()
```

`copyAsync` (for photo copying from Android `content://` URIs) was kept from the legacy import as the new `File.copy()` cannot handle camera URIs directly.

---

## How to Run

```bash
cd coffeemaster
npx expo start
# Scan the QR code with Expo Go on your Android phone
```

> Phone and Mac must be on the same Wi-Fi, or press `t` for tunnel mode.
