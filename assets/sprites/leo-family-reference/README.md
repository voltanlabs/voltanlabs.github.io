# Pristine Leo family — approved visual references

Approved by Dennis, 2026-12-06. The authoritative 3/4-view reference files are also the production portraits (see manifest.json). This avoids divergent duplicate masters. Preserve the existing game filename and stable species ID `leozues`; the approved reference is named **Leozeus**. Species names, IDs, mechanics, rarity and upgrade rules are unchanged by this art-only release.

| Stage | Approved visual identity |
| --- | --- |
| Leovolt | Curious cub, small swept tuft, subtle blue fur patterns, single gold lightning bolt |
| Leothor | Athletic adolescent, confident eyes, developing charged mane, cyan circuit lines, double bolt |
| Leozeus | Regal adult, fuller storm-like mane, more muscular proportions, branching circuits, triple bolt |

All portraits are 1024 × 1024 RGBA PNG, centered horizontally, with artwork fitted into an 896 × 896 maximum extent and a common nominal bottom baseline of y=960. The original high-resolution Leovolt production art was retained and reframed; the other two use the approved redesigned references. Existing orthographic references and legacy GIF/sheets are preserved as historical or separate pose assets.

## Leovolt gameplay animation review

The user-supplied V5 suite is registered in `../../spritesheets/leovolt-gameplay/` as reviewed source artwork, **not yet bound to runtime**. Its manifest defines 21 clips / 115 frames; character and optional FX atlases are 2304 × 5376, 256 px cells, nine columns and 21 rows. Left-facing art uses the shared (128,231) origin. Keep character/FX facing synchronized, use the per-frame durations, and hold terminal one-shots until the game selects another visual state. Events are zero-based and presentation-only.

Use the existing game state as authority for impact, dodge, faint, victory, Download, breakout and switching. Do not dispatch damage, spending, rewards or turn transitions from atlas events. Static artwork remains the active path for all three species until a dedicated visual player is implemented and tested. The older 9-frame GIF-derived sheet is not overwritten; its schema differs from V5. No gameplay or move changes are included.

The offline review HTML remains in the supplied V5 ZIP; the repository contains its source atlases, metadata, audit and README only.

Review findings: all 115 frame cells, clip durations, event indices and both atlas dimensions were checked. Four fully transparent endpoints are intentional: encounter-in and breakout start invisible, downloaded and switch-out finish invisible. The poses and effects are consistent with the approved cub. The live battle renderer currently uses static Three.js textures and motion effects, not an atlas player; V5 must be connected as presentation-only in a separate runtime step.
