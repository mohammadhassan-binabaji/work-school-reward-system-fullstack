# Changelog

## 4.1.2 - 2026-12-31

### Fixed

- Disabled OS-level Force Dark on Android 10 / MIUI 12 (`forceDarkAllowed="false"`, `WebSettingsCompat` opt-out, and `color-scheme: only light`) so the light theme renders accurately.
- Synchronized Android status bar and navigation bar backgrounds and icon contrast with the active app theme via `SystemChromePlugin`.
- Removed `viewport-fit=cover` from `index.html` so Capacitor 8 `SystemBars` consistently applies native window-inset padding across WebView versions (preventing top/bottom header and navigation overlap and unclickable buttons on WebView >= 140).

## 4.1.1 - 2026-12-28

### Changed

- Split the profile tab ranking card into two side-by-side RTL cards for school rank (`رتبه در مدرسه`) and class rank (`رتبه در کلاس`).
- Removed the `«مشاهده رتبه‌بندی»` button and hardcoded trend label; tapping each card opens the leaderboard bottom sheet directly on its corresponding tab.
- Added parallel pre-fetching for class and school rankings, race-safe tab refreshes, loading placeholders (`—` instead of `?? 1`), and muted/empty states when a student has no class.

## 4.1.0 - 2026-12-28

### Added

- Added a complete light theme (pale ice-blue white surfaces with royal blue and controlled cyan accents) while preserving the existing dark theme as default.
- Added centralized theme management (`useTheme`) with `dark`, `light`, and `system` support, `localStorage` persistence, FOUC-preventing pre-paint initialization, and Capacitor `SystemBars` synchronization.
- Added a direct theme toggle button in `StudentHeader` and `LoginView` displaying the active theme icon.
- Added light-mode tier palettes (`TIER_THEMES_LIGHT`) in `@student-reward/shared`.

## 4.0.0 - 2026-11-20

### Added

- Added versioned Android update metadata with per-distribution availability and release notes.
- Added collapsed user-facing release notes and channel selection to the Android update flow.

### Changed

- New Android builds compare numeric `versionCode` values and read `app-version-v2.json`.
- Preserved the legacy `app-version.json` format for previously installed app versions.

## 3.2.6 - 2026-11-20

### Changed

- Disabled activity submissions while a verification request is pending.

## 3.2.5 - 2026-11-19

### Added

- Added a show/hide password control to the Student login form.

## 3.2.4 - Initial implementation

- Initial implementation of the Student frontend.
- No Student frontend changes were included in the Admin grade-filter update.
