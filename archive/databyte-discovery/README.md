# Archived Data Discovery shell

The former `databyte-discovery.html` runtime was retired as the primary game entry point on 2026-08-12.

The active game is now [`/three-battle/`](../../three-battle/), which owns the current standalone Three.js Data Discovery runtime, save namespace, battle loop, progression, capture, regions, Dex, and presentation.

The redirect at the former URL is intentional so existing bookmarks continue into the current game. The legacy runtime remains recoverable from Git history by restoring `databyte-discovery.html` from the commit immediately before the cutover.

The current runtime decision is documented in [`docs/data-discovery-current-runtime.md`](../../docs/data-discovery-current-runtime.md). The older phase pages and standalone Dex snapshot are preserved in `legacy-pages/`; DataByte Arena remains a separate historic prototype and is not part of this archive boundary.

## Executable archive retirement

Historical executable copies are no longer shipped. Recover exact source from commit `27fd925c3e79417db76efb8ff79f78b13d6e8fa0`. Markdown records and assets are retained. Removed archive paths and original blob IDs:

- `archive/databyte-discovery/legacy-pages/databyte-discovery-backup-phase38.html` — `7aad720c1de61308d9b9bd2aedcd6ffbcf3cf148`
- `archive/databyte-discovery/legacy-pages/databyte-discovery-phase382.html` — `aa0faf2bc0207a71363637081cb385b1d1f219df`
- `archive/databyte-discovery/legacy-pages/databytedex.html` — `887b948e4b7de86184e03c830227e129f93e8806`
- `archive/databyte-discovery/page-history/databyte-discovery-backup-phase38.html` — `417c879f0803f32fba24334e7cd809ab78d89c35`
- `archive/databyte-discovery/page-history/databyte-discovery-phase382.html` — `aefa569d4b6fcb28824a2e49b76ef17fc512fe98`
- `archive/databyte-discovery/product-app-history/databyte-discovery-product-app-v3-2.js` — `de21494a8a9506705adb84f6c0314f36b4a38d1b`
- `archive/databyte-discovery/product-app-history/databyte-discovery-product-app-v3-3.js` — `4d215f8e7363b64f886114d3a545693e5cfddd6a`
- `archive/databyte-discovery/product-app-history/databyte-discovery-product-app-v3-4.js` — `f78bf9b1bb9beb08be2b75347da912a1c7575c33`
- `archive/databyte-discovery/product-app-history/databyte-discovery-product-app-v3-5.js` — `0360952ae426803b4b2cd26423281fe5bdb41a74`
- `archive/databyte-discovery/product-app-history/databyte-discovery-product-app-v3.js` — `fdb515a3779297f41f30bce49fb79ea741f1fd77`
- `archive/databyte-discovery/product-app-history/databyte-discovery-product-app.js` — `ca9c49973a7002b647b7e56c69b9a11c1b160080`
- `archive/databyte-discovery/product-app-history/databyte-standalone-app.js` — `31e93db725c4d1e326821f3202923c4ed4e7436b`
- `archive/databyte-discovery/recovery-diagnostics/databyte-discovery-runtime-diagnostic.html` — `6f5c59cc71b929af947c8a3b3da277a842d34d07`
- `archive/databyte-discovery/recovery-diagnostics/dd-battle-presentation-runtime.js` — `776d1e650a398c5539564c10c2ab2f07d2420196`
- `archive/databyte-discovery/recovery-diagnostics/dd-runtime-prefix-12.js` — `bc978e9c677e450bcf3a833a17e51f600344e9d9`
- `archive/databyte-discovery/recovery-diagnostics/dd-runtime-prefix-18.js` — `0e36030682f19e81aac3672f87b9ae4096592cd1`
- `archive/databyte-discovery/recovery-diagnostics/dd-runtime-prefix-19.js` — `8443f7b8755c607bedfa72a719df775038072c66`
- `archive/databyte-discovery/recovery-diagnostics/dd-runtime-prefix-20.js` — `33b538cbdf01567a635eed4aa4d95ff2dda95aa0`
- `archive/databyte-discovery/recovery-diagnostics/dd-runtime-prefix-21.js` — `be5fe0a16c84b964331805ad2c229386f1c42368`
- `archive/databyte-discovery/recovery-diagnostics/dd-runtime-prefix-22.js` — `d4f376fa05977994c748ac30c16d189a1ea9e039`
- `archive/databyte-discovery/recovery-diagnostics/dd-runtime-prefix-23.js` — `8bc728870a417f9e941500b3d615a52470d8f034`
- `archive/databyte-discovery/recovery-diagnostics/dd-runtime-prefix-6.js` — `454f917a7a94331bd600a69198ed000a183ca1ca`
- `archive/databyte-discovery/runtime-compatibility/dd-battle-experience-4-2.js` — `871533cfe9f25a11d470282f5c31a31dbc80d912`
- `archive/databyte-discovery/runtime-compatibility/dd-collection-dex-runtime-bridge.js` — `09eb05bf2c2859baad2f189c2e0ac9bf3644b00a`
- `archive/databyte-discovery/runtime-compatibility/dd-collection-runtime.js` — `73d6da79ee48170f73470844862e4742991a4392`
- `archive/databyte-discovery/runtime-compatibility/dd-dex-runtime.js` — `397c6f5215fc3a0ab8eae46f6dc563f938c03247`
- `archive/databyte-discovery/runtime-compatibility/dd-health-signal-bridge.js` — `ee1ce808ce9416dc7ca523037a087ee2dbb64d17`
- `archive/databyte-discovery/runtime-compatibility/dd-inventory-runtime.js` — `cb6fc8868d86cb8964e4906e03cf8374c7242036`
- `archive/databyte-discovery/runtime-compatibility/dd-layout-viewport-lock-4-2.js` — `ca9d1572c5201446a62661a62de1da546b1fbace`
- `archive/databyte-discovery/runtime-compatibility/dd-party-runtime.js` — `625435c9f8e33cd68a6c52cd9000606bb451175e`
- `archive/databyte-discovery/runtime-compatibility/dd-party-switch-battle-bridge.js` — `73f8a71de2424a9bdb74f84f8104a1b6f4f28df4`
- `archive/databyte-discovery/runtime-compatibility/dd-party-switch-refresh.js` — `c5d9839dd8b2a0650c4d5b5743484b0b7ed49d25`
- `archive/databyte-discovery/runtime-compatibility/dd-party-switch-runtime.js` — `fbc10169e79fe18097ed72bebe85c36dd94813fe`
- `archive/databyte-discovery/runtime-compatibility/dd-party-switch-ui.js` — `b1ec75b28567274c7dfad445f2612f3f1c60b632`
- `archive/databyte-discovery/runtime-compatibility/dd-scan-bg.js` — `b4ed793ad909a46db1e5b29321ff92a4745b1559`
- `archive/databyte-discovery/runtime-compatibility/dd-scanner-behavior-4-3.js` — `11c85563f43a4ba81435473ef87baef88d50f7f0`
- `archive/databyte-discovery/runtime-compatibility/dd-scanner-os-runtime.js` — `7d3325eea86d4af67bc307e92eb4cadbc8ce8efd`
