# Shared header first paint

VoltArcade includes a static snapshot of partials/header.html in its header mount. The shared loader recognizes data-vl-prerendered and binds the existing DOM without replacing it. When editing the shared header, regenerate the VoltArcade snapshot as part of the same change. Other pages still fetch the shared partial with normal HTTP caching; footer fetching runs concurrently and no longer blocks menu initialization. No full-page loading overlay is used.

Follow-up: automate snapshot generation across public pages and test first paint on throttled mobile connections.
