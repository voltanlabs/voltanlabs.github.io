# Data Discovery — Three.js

Standalone Three.js battle product for VoltanLabs. This product is intentionally isolated from the existing DataByteSprites runtime. It uses the vendored Three.js module and existing creature sprite art, while owning its own scene, battle state, controls, and presentation.

Open `index.html` through a local static server (for example VS Code Live Server) so the ES module and sprite assets load correctly.

The complete current gameplay rules are documented in [THREE-BATTLE-RULEBOOK.md](./THREE-BATTLE-RULEBOOK.md). The rulebook should be updated in the same commit as any gameplay-rule change.

## Standalone packaging

The editable configuration chart lives at `/studio/databytesprites/type-chart.json`.
Before packaging an offline or executable build, regenerate and verify the embedded
runtime fallback:

    node studio/tools/generate-runtime-type-chart.mjs
    node studio/tools/generate-runtime-type-chart.mjs --check

The packaged game can use `three-battle/data/type-chart.generated.js` without the
Studio folder. Web builds may refresh from the Studio chart, while standalone builds
retain the embedded chart if that refresh is unavailable.

## Ownership and persistence

`session.js` is the single owner of the Three.js profile boundary. Inventory, progression, missions, regions, events, discovery codes, reward history, party slots, repository, HP, Dex records, and coins use the `DataByteSession` API and the `vl_three_battle_*` namespace. `resetSave()` clears every key in that namespace without touching the original DataByteSprites game.

The retired non-canonical enemy loop has been removed. The page uses the canonical battle loop in `main.js` with the imported `battle-ai.js`, `battle-rules.js`, `battle-state.js`, and `battle-render.js` modules.

## Runtime architecture audit

See [Runtime Ownership Map v1.0](./OWNERSHIP-MAP.md) for the observed current owners, compatibility overrides, script order and unresolved architecture risks. The rulebook remains the gameplay authority.

## Sprite animation core

`sprite-animation.js` owns atlas loading, frame selection, duration, loop and handoff playback, and CanvasTexture lifetime. The data registry at `data/animation-registry.json` maps stable species IDs to their approved suites in `../assets/spritesheets/`. The battle coordinator requests visual cues only after accepted actions; animation does not determine damage, capture, rewards or turn progression. Static portraits remain in all collection/Dex screens and support unregistered sprites, failed asset loads and reduced-motion users. The rest/idle/sit/sleep and switch-out clips are registered for future choreography; no new screen or turn timing is imposed. The PWA caches the registry, module, and all referenced gameplay atlases.

To add a species, register its reviewed atlas manifest and update the service worker asset list and tests. Run `node --test tests/three-battle-runtime.test.mjs tests/leo-visual-references.test.mjs tests/sprite-animation.test.mjs` before release. Browser appearance, mobile performance and full offline installation require live playtesting.


### Economy (v0.1.27)
Fresh profiles start with 3 DataByteCoins and 0 Bytecoins. Victory grants ADMIN XP, attributed creature Bytes and at least 10 Bytecoins (floor(base XP / 2), minimum 10). A separate 10% victory roll grants one DataByteCoin. Buy containers in Item Cache on the scanner for 25 Bytecoins. Download spends one container and never automatically refunds it. Direct Download retains XP/Bytes and field item rewards, but grants no Bytecoins or containers. Existing mission/event rewards remain separate.
