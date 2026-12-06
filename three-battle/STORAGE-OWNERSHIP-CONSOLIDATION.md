# Three.js storage ownership consolidation

Approved scope: first milestone of the one-owner review, following Phase 6.3. Production entry is /three-battle/index.html. Baseline main: b4abfa416dc9af7167d2b029c723a4c56d1da01a.

## Historical reconciliation

The v4 architecture, retirement evidence register, archived README records, and Studio reconciliation are historical evidence, not instructions to restore or run old code. The public redirect remains. Archived executables are recoverable from 27fd925c3e79417db76efb8ff79f78b13d6e8fa0; the old builder from 10ec941ae3568334b7151b18ee7eff2d74a5a9f4; bootstrap, bundle and Studio loader from 3f342adddbe3edf0f0778e8bb4c07bb4f324b4f3. No historical file is moved, deleted, or reactivated in this pass.

## Transfer register

| Former active layer | Canonical replacement | Disposition |
|---|---|---|
| party-handoff.js | instance-storage.js / setStarter, setLead | retained source, no production entry or precache |
| storage-sync.js | instance-storage.js / slots | retained source, no production entry or precache |
| profile-normalizer.js | instance-storage.js / reconcileProfile | retained source, no production entry or precache |
| session.js legacy instance implementations and capture wrapper | instance-storage.js / instance API installation | superseded code removed; exact prior implementation recoverable at baseline |
| session.js recoverAll, legacy scan/round healing | instance-storage.js / recoverAll | Signal Reboot remains; unused passive heal functions not exposed |
| session.js legacy swap and attemptCapture | existing slot operations and live battle Download path | no active entry script calls these APIs; obsolete direct mutation and alternate chance path not exposed |

The session facade remains the profile, roster and save-export boundary; instance storage validates and commits instance changes and calls the profile import boundary and inventory owner. Save version stays 1. Unspecified fields in partial imports are retained; malformed version, unknown species, duplicate explicit UIDs and invalid profile numbers fail before imported data is committed. The existing special-upgrade journal remains intact. This is not a new multi-tab or general atomic save transaction.

Evidence: HTML direct entries, static relative imports, service-worker precache, active script call sites, current ownership and Studio production registries, and runtime regression tests. Historical source remains in place until separate consumer verification establishes archival eligibility. The source inventory is reconciled from the prior observed graph plus current HTML; verify again with a deployed master report.

## Validation gates

Run the existing Three.js regression workflow, production data and roster/stage audits, and Studio integrity checks. Browser smoke tests should cover starter selection, switching, repository handoff, Signal Reboot, save export/import and offline upgrade. CI is not evidence of live deployment.

Follow-up: [Download consolidation](DOWNLOAD-OWNERSHIP-CONSOLIDATION.md). Remaining sequence: status, battle transactions, encounter, presentation, and final Studio/ownership gates. No combat tuning, roster change, or draft activation in this pass.
