# Shared header first paint

Public shared-header pages contain generated snapshots of `partials/header.html`. Run `node scripts/sync-public-headers.mjs` from the repository root after changing the partial, then commit the generated pages. CI checks for drift on pushes and pull requests; it does not modify files or gate the existing Pages deployment. The loader binds the existing DOM without replacing it. Legacy, Studio and standalone game/tool layouts are not migrated by this change. Add new shared-header pages to the generator list. Test on throttled mobile connections.
