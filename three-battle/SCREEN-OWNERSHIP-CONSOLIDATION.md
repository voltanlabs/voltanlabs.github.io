# Phase 6.3 — primary screen ownership

Base: `4851bb85515e9266ae4c0768394efe69d54a7c34`, which removed the competing encounter observer. Release 101 / PWA 0.1.21.

- `os-nav.js / DataByteScreen` is the sole primary visibility writer. It gates starter selection, owns the route and restores auxiliary panels on transition.
- `main.js` retains battle/scan lifecycle coordination; it requests discovery after committed scan handoff, battle after accepted entry, and scanner on cancellation or region selection. It closes auxiliary panels before outcome dialogs; it does not independently toggle primary views.
- `encounter.js` renders the composed record and delegates actions. Discovery remains visible during direct Download animation. `starter.js` requests scanner only after successful starter selection; saved profiles do not rewrite the active UID merely to initialize UI.
- `switch-ui.js` owns one voluntary-switch dialog; close invalidates stale choices. `world-map.js` owns its map dialog with explicit close. Forced replacement and Download outcomes retain main's outcome dialog.
- Removed unused main-local Party rendering and duplicate Dex tally; slots-ui and dex-ui remain their owners.
- No archive moves, reactivations, save namespace changes, game-data generation, or balance changes. Source inventory preserves prior static baseline and 37 direct entries; OS navigation precedes starter.

Regression coverage: route exclusivity, starter gate, auxiliary panel restoration, delegate-only discovery, stale switch rejection structure, scan-code handoff and Download cancellation. Full repository CI and live browser smoke are separate verification gates; offline service-worker transition still requires an explicit live test.
