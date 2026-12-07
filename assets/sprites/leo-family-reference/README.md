# Pristine Leo family — approved visual references

Approved by Dennis, 2026-12-06. The authoritative 3/4-view reference files are also the production portraits (see manifest.json). This avoids divergent duplicate masters. Preserve the existing game filename and stable species ID `leozues`; the approved reference is named **Leozeus**. Species names, IDs, mechanics, rarity and upgrade rules are unchanged by this art-only release.

| Stage | Approved visual identity |
| --- | --- |
| Leovolt | Curious cub, small swept tuft, subtle blue fur patterns, single gold lightning bolt |
| Leothor | Athletic adolescent, confident eyes, developing charged mane, cyan circuit lines, double bolt |
| Leozeus | Regal adult, fuller storm-like mane, more muscular proportions, branching circuits, triple bolt |

All portraits are 1024 × 1024 RGBA PNG, centered horizontally, with artwork fitted into an 896 × 896 maximum extent and a common nominal bottom baseline of y=960. The original high-resolution Leovolt production art was retained and reframed; the other two use the approved redesigned references. Existing orthographic references and legacy GIF/sheets are preserved as historical or separate pose assets.

## Gameplay animation core

The registry at `three-battle/data/animation-registry.json` binds the approved Leovolt V5, Leothor V1 and Leozeus V1 suites to their unchanged species IDs. Each defines 21 clips and 115 frames. The atlases use 256px transparent cells and left-facing art; the player plane mirrors both character and effects together. The existing game portraits remain the canonical static references and the fallback.

The production Three.js battle scene uses `three-battle/sprite-animation.js` to play the registered atlases. Accepted moves, reactions, battle entrance, low HP, terminal results and Download outcomes select visual clips; the remaining rest and switch-out clips are available for future screen choreography. No animation event owns a gameplay mutation. Clip timing never delays or duplicates a battle transaction. Non-registered species, reduced-motion settings and unavailable atlas assets retain static portraits.

The full review packages remain the source for pose artwork and offline review; the production repository contains only atlases, metadata, audit and README. Older orthographic and GIF assets remain unchanged.
