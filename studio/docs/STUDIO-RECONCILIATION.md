# Studio reconciliation register

Baseline: 1bebb1b51d2cc2c141edf2fd8a7117ba829203c4. Production Data Discovery: /three-battle/index.html. Gameplay authority: /three-battle/THREE-BATTLE-RULEBOOK.md. Observed ownership: /three-battle/OWNERSHIP-MAP.md.

## Registry path audit

23 missing absolute file-reference occurrences across seven JSON registries. This is not a count of unique missing files or confirmed runtime failures.

| Registry | Missing references | Review |
|---|---:|---|
| knowledge/index.v2.json | 12 | seven module/asset manifests, four old runtime owner paths, one migration source |
| knowledge/studio-operations.json | 2 | module manifests |
| diagnostics/sources.json | 1 | old product app v3.5 |
| runtime/load-order.json | 5 | historical bridge scripts |
| databytesprites/source-files.json | 3 | historical app scripts |
| intelligence/core.manifest.json | 0 | paths exist; ownership still outdated |
| databytesprites/game-data.v1.json | 0 | paths exist; semantics pending |

## Engine review

Validation Engine reads sources.json and rules.json. Phase 3.7 ownership validator also directly reads legacy load-order, source-files and knowledge registry; it has fallback EXPECTED owners. Asset search hardcodes Studio species/move preview paths. Changing JSON alone is insufficient. Runtime Visualizer reads the legacy manifest and emits local visualizer events; not evidence of a live production session.

## Migration gates

1. Label historical diagnostics and visualizer explicitly (this commit).
2. Inspect full engine contracts and map every consumer before switching registries.
3. Build production manifest from actual entry scripts/imports, distinguish document order from execution order.
4. Reconcile authored Studio data against effective production data without overwriting lore or assets.
5. Scope legacy rules and repair suggestions; preserve historical reports.
6. Integrate existing CI results with provenance, not simulated passes.
7. Update dashboard and knowledge search; verify all paths.
8. Run browser diagnostics and export fresh report; compare F: drive before final sign-off.

No game code, validation scores, registry data or repair behavior changed in this milestone. Warning banners do not disable legacy engines. Audit is incomplete.

## Legacy retirement gate 1

Removed the manually dispatched v4 runtime rebuild and encoding-repair workflows. Both wrote the retired v4 bundle to main; neither builds Three.js production. Retain their history in Git. The species reconstruction workflow remains because its input is the current three-battle/data/species.json. Its legacy fallback and metadata require separate review. Runtime builder and executable assets remain pending consumer audit; no claim of complete retirement.

## Legacy retirement gate 2

Moved 46 retired v4 executable source descriptors out of the active diagnostics fetch list into historicalExecutableSources. Original status is retained as historicalStatus. These descriptors are reference records, not availability requirements. The legacy runtime manifest remains separately validated for historical structure. No executable files removed in this gate; downstream ownership and knowledge consumers still require migration before deletion.

## Production knowledge registry 3.1

Updated production search registry to reference itself, identify the 83-species metadata projection, separate repository-only workflow descriptors, and expose the 22 observed ownership responsibilities from the production ownership map. All public index paths checked against the repository tree. Legacy index.v2 remains for historical consumers; no gameplay changes or ownership certification.

## Species provenance reconciliation

Studio projection now references the production JSON roster, not the retired JavaScript roster. Reconstructor accepts JSON only and preserves explicit species IDs. All 83 input and output records matched before provenance-only changes. Production catalog itself remains unchanged; historical provenance strings embedded there are normalized on projection. Node check and live diagnostics pending.

## Source ownership reconciliation

Registered 48 production HTML script entries in document order, verified their paths against the repository tree, and linked the 22 observed responsibility contracts. Historical source-files.json explicitly scoped to v4; its existing consumers remain historical until migrated. No dependency edges inferred from script order, no exclusive ownership certification, no executable deletion.

## Production game data contract

Added a deterministic descriptor-only manifest and generator with --check. Fourteen source descriptors and related runtime paths checked against the repository tree. No copied gameplay values or inferred effective roster/move counts. Legacy manifest and generators remain for historical consumers. Node execution and browser verification pending.

## Intelligence Core reconciliation

Core manifest 0.2.0 registers production contracts and preserves historical governance. Manager 1.5.0 collects productionSource on completion and labels legacy-derived module outputs. Repair algorithms unchanged; no execution certification.

## Retirement update

The v4 runtime builder `studio/tools/build-data-discovery-runtime.mjs` and its archived migration caller are retired. Earlier build instructions are historical and must not be executed. Production entry: `/three-battle/index.html`. Removed executables are recoverable from Git commit `10ec941ae3568334b7151b18ee7eff2d74a5a9f4`. Bootstrap, bundle and remaining runtime files are pending consumer migration.

## Legacy bootstrap retirement

Removed `assets/js/dd-app-bootstrap.js`, `assets/js/dd-runtime-bundle.js` and the unused manifest-driven `assets/js/studio-runtime-loader.js`. Public entry redirects to Three.js; v2 page uses a separate script. Historical manifest remains readable but is not executable. References in historical records are provenance, not restore instructions. Recover original files from commit `3f342adddbe3edf0f0778e8bb4c07bb4f324b4f3`. Remaining v4 source modules retained pending historical test and global-consumer audit.

## Historical test retirement

Removed the v4-only regression executable from the current tree; recover it from commit `0aeeac531e2d452f75b5bc087ae85c912131fe0b`. Its public redirect assertion migrated to the production suite without pinning a cache query version. Historical behavioral tests are not equivalent to production coverage; replacement gameplay tests remain required. Production CI already invokes the production suite. No runtime source deletion in this commit.

## Legacy presentation retirement

Removed nine v4 presentation/shell modules and the historical runtime bridge checks. UI layout audit 1.1.0 no longer expects the retired presentation global; it observes the current document only and retains legacy wrapper detection. Historical source references remain provenance. Search results were checked for global consumers; archived copies remain pending cleanup. Recovery baseline: 2f527146105ccd4d9cad14773fadd05a49efb463. Production browser execution not verified.

## Former gameplay bundle retirement

All ten remaining v4 bundle sources removed. Global-reference search found historical compatibility scripts and archived Dex renderer consumers; current public Dex uses `/assets/public-dex.js`, and public Discovery redirects to Three.js. Historical compatibility scripts and old manifest generators still require cleanup; do not execute them as production. Recovery baseline: d8f32381869eeb1ba1c3fdce5847a6348a3ddeb8. No production gameplay files changed; live and CI verification pending.

## Compatibility script retirement

Removed 35 remaining `assets/js/dd-*.js` compatibility executables. Inspected all 29 non-archive HTML files outside Three.js and the Three.js entry; none directly references these scripts. The v2 encounter globals are supplied by `assets/includes.js`, with fallback values in its separate game script; both retained. Search checks are indexed and not exhaustive dynamic dependency proof. Historical registry and archive references remain pending reconciliation. Recovery baseline: 76006e868c447fb566205e63e1d9e372ad756159. Production execution and CI not verified.

## Dex and archive retirement

Removed three obsolete Dex compatibility scripts and 37 archived executable HTML/JS copies (1623506 bytes). Current public Dex uses independent renderer. Archive README records exact blob IDs and recovery baseline 27fd925c3e79417db76efb8ff79f78b13d6e8fa0. Historical registry references remain pending reconciliation. No production game or artwork changes.

## Generator consolidation

Retired three v4 manifest generator executables. Production manifest literal matches committed JSON byte-for-byte and all descriptor paths exist in baseline 0badb1b55711081ceb719965b805f7cdffc23fc6. Added production manifest and configuration fallback checks to runtime CI. Historical game-data.v1.json retained as provenance. Node execution and CI results pending.

## Registry retirement annotations

Annotated 120 retired executable descriptor occurrences as git-history-only and nonrequired. Replaced deleted public Dex renderer in diagnostics fetch registry with current public renderer. Legacy global requirements preserved as historical metadata. Legacy registry validation remains scoped historical; downstream ownership and repair algorithms still require migration. Baseline b24c84ca4127447f1268ca78a32a3ee71aa1a84e.

## Active validation source migration

Engine 1.3.0 and registry 0.5.0 separate 13 historical sources from active fetches; add five production descriptors. Historical items excluded from active record model; empty coverage categories no longer score 100. Existing ownership validator, rules metadata, calibration and downstream repair/coverage modules still need migration. Registry health is not gameplay certification. Browser and CI verification pending.

## Production ownership validation

Replaced v3.5/v4 owner checks with one production descriptor validator and compatibility report adapter. Compare observed HTML entry paths to inventory, validate unique descriptors, preserve documented boundary review warnings. Static mapping never certifies exclusive ownership or gameplay. Existing rules metadata remains historical pending migration. Browser and CI tests pending.

## Validation rules contract 0.3.0

Preserved exact prior rules in rules.legacy-v4.json; removed four obsolete active rule groups and canonicalRuntime v4 metadata. Added production static source and ownership descriptor contracts with implementation paths. Species and configuration contracts unchanged. Rule metadata describes existing checks; it does not introduce new gameplay enforcement. Runtime audit and downstream scoring remain pending. Browser and CI verification pending.

## Runtime audit migration

Runtime Audit 2.0.0 checks Studio script registrations, treats missing manifest and unregistered scripts as review conditions, and consumes Validation Engine productionSource status without reimplementing the inspector. Refreshes on diagnostics and production validation events. Execution remains unverified. Runtime dependency validator and manifest completeness require follow-up. Browser and CI verification pending.


## Dependency reconciliation

Validation Engine 1.4.0 exports all indexed references and repair suggestions; UI previews remain bounded. Permitted references are not verified. Duplicate mechanics nodes are reported. Graph Viewer 2.1.0 exports production static graph separately and refreshes on production inspection completion. Two-way hints are not exhaustive cycle detection. Runtime Dependency Validator 1.1.0 requires a manifest and does not infer execution order from catalog order. CI and browser verification pending.


## Coverage and health calibration

Integrity-v2 uses error and warning penalties only; legacyHealthScore preserves the former formula for comparison. Coverage remains separate. History records scoring version and avoids cross-version health deltas. Predictive pressure excludes informational findings from direct pressure and repair workload; confidence is heuristic. Evolution readiness is explicitly execution unverified. Subsystem matching remains heuristic and unmeasured subsystems require further UI reconciliation. Production static inspection remains independent. CI and browser verification pending.


## Master report integrity

Canonical integrity-v2 scoring is no longer overwritten by the compatibility calibrator. Master report collects current registered module outputs silently to avoid recursive collection events. Export readiness checks report completeness, counts, canonical score and terminal static inspection status; readiness does not imply successful inspection or gameplay. Snapshot preserves full findings and repair suggestions plus scoring metadata. Runtime verification pending.

## Master report output inventory (0.3.0)

The manifest declares 15 required report outputs and three infrastructure components. Verifier 1.5.0 checks the inventory from the validation source record, missing and unexpected outputs, and duplicate declarations. Complete means export completeness, not gameplay readiness. Partial JSON exports remain available. Cache reference master-report-verifier-6 confirmed on main.

Manual gameplay smoke test reported by project owner on 2026-12-02: no observed bugs or nonworking features, perceived faster response. Exact tested revision and test coverage not recorded; no benchmark or comprehensive execution certification claimed. Automated regression and fresh export verification remain pending.

## Auto Repair 2.2.0 and Nullbot reference reconciliation

Repair projections delegate to the validation engine's existing integrityScore owner, count eligible error and warning reductions separately, exclude informational findings, and report unavailable when canonical scoring is unavailable. Projections are conditional dry-run estimates, not verified repairs. Nullbot assetRefs uses the repository-root path in the production catalog and its Studio projection; the reconstruction tool preserves assetRefs from the production record. Sprite filenames and gameplay code remain unchanged. Browser and generator execution verification remain pending.

## Dependency file verification (1.6.0)

Unique explicit local JSON and PNG references are probed with four concurrent requests and an eight-second timeout. JSON parsing and PNG signature checks are basic file evidence, not schema or execution certification. Missing or malformed targets generate one warning per target; transient failures remain unverified. Graph exports distinguish verified-file edges from indexed-ID resolution. Other file formats remain unverified.

## Production coverage (Validation Engine 1.7.0)

The legacy coverageScore measures knowledge metadata, not inventory completeness. productionCoverage compares the observed static graph with the registered production inventory, separating direct entries, transitive paths, order, loading mode and reachability. Empty denominators are unmeasured. Neither ownership nor execution is certified.

## Production inventory 1.1.0

Rebuild from a complete canonical static-source master report using `node studio/tools/reconstruct-production-source-inventory.mjs <master-report.json> <source-commit>`. Direct order is preserved; imported modules and vendor/generated classifications are explicit. Static imports do not certify execution or exclusive ownership.

## Three.js storage ownership consolidation

The production ownership registry and direct-entry inventory reflect removal of three storage wrappers from the active HTML and cache. The earlier graph baseline is preserved; a fresh live master report is still required to verify deployment and observed reachability. The v4 registry, archived executable recovery references and historical reports are unchanged. See /three-battle/STORAGE-OWNERSHIP-CONSOLIDATION.md.

## Three.js Download ownership consolidation

Production ownership and source descriptors now identify capture-control.js / DataByteDownload as the transaction and chance owner. The static species gameplay audit invokes that API directly instead of extracting main.js source. The direct entry inventory removes four compatibility scripts; historical source remains retained and fresh live master report verification remains pending. See /three-battle/DOWNLOAD-OWNERSHIP-CONSOLIDATION.md.

### Phase 6.3 status ownership

The production source inventory reconciles one removed HTML entry (`move-effects.js`) and one removed import (`battle-status.js`) against the existing observed graph. The production knowledge and generated game-data descriptor point to `status-effects.js / DataByteStatusRuntime` and its coordinating caller in `main.js`; no authored species, move or status values were rebalanced. The inventory is reconciled source evidence, not a fresh deployed execution report. The historical Studio/v4 registry remains unchanged.

### Phase 6.3 battle transactions

The production knowledge registry identifies `battle-state.js / createBattleState.transaction` as the encounter lifecycle and lock owner. The existing graph is unchanged: 40 direct entries, no new compatibility layer or imported module. Source registry retains the previous observed baseline; release 99 / PWA 0.1.19 requires a fresh deployed report and live playtest. Legacy Studio/v4 documentation remains historical.

### Phase 6.3 encounter composition consolidation

Production knowledge identifies `region-encounters.js / DataByteEncounters.prepare` as sole scan composition owner and `regions.js / select` as region selection owner. The three retired wrappers remain historical files, unloaded and uncached; source inventory reconciles 37 direct entries against the prior observed baseline. Release 100 / PWA 0.1.20 preserves the gameplay audit snapshot and all permanent code mappings; fresh deployment and offline verification are separate. See [encounter ownership record](../../three-battle/ENCOUNTER-OWNERSHIP-CONSOLIDATION.md).

## Phase 6.3 primary screen ownership

Release 101 / PWA 0.1.21 retains the 37 direct scripts and static imports; source inventory moves `os-nav.js` before `starter.js` in document order. Production knowledge records `DataByteScreen` as the sole primary routing owner. See [screen ownership record](../../three-battle/SCREEN-OWNERSHIP-CONSOLIDATION.md). Live offline upgrade remains a separate validation gate.
