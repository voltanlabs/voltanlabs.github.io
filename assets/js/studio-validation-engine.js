// assets/js/studio-validation-engine.js
// Phase 1.2 Repository Integrity Engine for VoltanLabs Studio Diagnostics.

(function () {
  const SOURCE_REGISTRY = "/studio/diagnostics/sources.json";
  const RULES_MANIFEST = "/studio/validation/rules.json";
  const ENGINE_VERSION = "1.15.0";
  let latestReport = null;

  function asArray(value) { return Array.isArray(value) ? value : []; }
  function compact(values) { return values.filter((value) => value !== undefined && value !== null && value !== ""); }
  function unique(values) { return [...new Set(compact(values))]; }
  function flatten(value) {
    if (Array.isArray(value)) return value.flatMap(flatten);
    if (value && typeof value === "object") return Object.values(value).flatMap(flatten);
    return value === undefined || value === null ? [] : [String(value)];
  }
  function splitCollection(collection) { return String(collection || "").split(",").map((name) => name.trim()).filter(Boolean); }
  function getCollection(data, collection) {
    if (collection === "file") return [];
    return splitCollection(collection).flatMap((name) => asArray(data[name]));
  }
  function idOf(item) {
    if (!item) return "";
    if (item.id || item.attackingElement || item.name || item.label) return item.id || item.attackingElement || item.name || item.label;
    if (item.source && item.target) return `${item.source}->${item.target}:${item.edgeType || "edge"}`;
    return "";
  }
  function titleOf(item) {
    if (!item) return "record";
    if (item.name || item.label || item.attackingElement || item.id) return item.name || item.label || item.attackingElement || item.id;
    if (item.source && item.target) return `${item.source} → ${item.target}`;
    return "record";
  }
  function normalize(value) { return String(value || "").trim().toLowerCase(); }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
  }

  async function fetchJson(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  }
  async function fetchText(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.text();
  }

  function finding(severity, rule, message, detail) { return { severity, rule, message, detail: detail || null }; }

  function buildRepositoryModel(records, rules) {
    const ids = new Map();
    const aliases = new Map();
    const references = [];
    const graphNodes = new Set();
    const graphEdges = [];
    const reverseReferences = new Map();
    const sourceIndex = new Map();

    function addId(id, record, item) {
      if (!id) return;
      const key = String(id);
      if (!ids.has(key)) ids.set(key, []);
      const owner = { sourceId: record.id, kind: record.kind, label: record.label, itemTitle: titleOf(item), path: record.path };
      const ownerKey = JSON.stringify(owner);
      const existingKeys = new Set(ids.get(key).map((entry) => JSON.stringify(entry)));
      if (!existingKeys.has(ownerKey)) ids.get(key).push(owner);
      aliases.set(normalize(key), key);
      sourceIndex.set(key, { sourceId: record.id, kind: record.kind, label: record.label, path: record.path });
    }

    function addAlias(alias, canonical) {
      if (!alias || !canonical) return;
      aliases.set(normalize(alias), canonical);
    }

    asArray(rules.knownGlobalIds).forEach((id) => {
      ids.set(id, [{ sourceId: "validation-rules", kind: "knownGlobalId", label: "Validation Rules", itemTitle: id, path: RULES_MANIFEST }]);
      addAlias(id, id);
    });

    records.forEach((record) => {
      record.items.forEach((item) => {
        const id = idOf(item);
        addId(id, record, item);
        addAlias(titleOf(item), id);
        if (item.name && item.id) addAlias(item.name, item.id);
      });

      if (record.kind === "mechanicsGraph") {
        asArray(record.data.nodes).forEach((node) => { addId(node.id, record, node); graphNodes.add(node.id); });
        asArray(record.data.edges).forEach((edge) => graphEdges.push(edge));
      }
    });

    ids.set("*", [{ sourceId: "wildcard", kind: "wildcard", label: "Wildcard", itemTitle: "*", path: null }]);
    aliases.set("*", "*");

    records.forEach((record) => record.items.forEach((item) => collectReferences(record, item).forEach((ref) => {
      references.push(ref);
      const canonicalTarget = resolveCanonicalId(ref.target, { ids, aliases });
      if (!canonicalTarget) return;
      if (!reverseReferences.has(canonicalTarget)) reverseReferences.set(canonicalTarget, []);
      reverseReferences.get(canonicalTarget).push(ref);
    })));

    return { ids, aliases, references, graphNodes, graphEdges, reverseReferences, sourceIndex };
  }

  function resolveCanonicalId(value, model) {
    if (!value) return null;
    const direct = String(value);
    if (model.ids && model.ids.has(direct)) return direct;
    return model.aliases ? model.aliases.get(normalize(direct)) || null : null;
  }

  function collectReferences(record, item) {
    const owner = idOf(item) || titleOf(item);
    const refs = [];
    const fields = ["dependencies", "relatedSpecies", "relatedSystems", "relatedCharacters", "learnedBy", "assignedTo", "requires", "assetRefs", "dexRefs"];
    fields.forEach((field) => {
      flatten(item[field]).forEach((value) => {
        if (!value) return;
        refs.push({ owner, ownerTitle: titleOf(item), ownerKind: record.kind, field, target: value, source: record.label, sourceId: record.id, sourcePath: record.path });
      });
    });
    if (record.kind === "mechanicsGraph") {
      if (item.source) refs.push({ owner, ownerTitle: titleOf(item), ownerKind: record.kind, field: "edge.source", target: item.source, source: record.label, sourceId: record.id, sourcePath: record.path });
      if (item.target) refs.push({ owner, ownerTitle: titleOf(item), ownerKind: record.kind, field: "edge.target", target: item.target, source: record.label, sourceId: record.id, sourcePath: record.path });
    }
    return refs;
  }

  function isReferenceAllowed(ref, model) {
    if (!ref.target) return true;
    if (model.ids.has(ref.target)) return true;
    if (model.aliases.has(normalize(ref.target))) return true;
    if (String(ref.target).startsWith("/")) return true;
    if (String(ref.target).startsWith("#")) return true;
    if (String(ref.target).startsWith("future-")) return true;
    if (String(ref.target).startsWith("asset-")) return true;
    if (String(ref.target).startsWith("databytedex-")) return true;
    return false;
  }

  function validateAvailability(sources) {
    return sources.filter((source) => !source.ok).map((source) => finding("error", "registry-availability", `${source.label} failed to load: ${source.error}`, source.path));
  }

  function validateSchema(records) {
    return records.filter((source) => source.data && !source.data.schemaVersion).map((source) => finding("error", "registry-availability", `${source.label} missing schemaVersion`, source.path));
  }

  function validateDocumentationDrift(sources, rules) {
    const required = asArray(rules.documentationDrift && rules.documentationDrift.requiredReadmePhrases);
    const readme = sources.find((source) => source.id === "readme" && source.ok && source.text);
    if (!required.length) return [];
    if (!readme) return [finding("warning", "documentation-drift", "README documentation source is not registered or failed to load", { path: "/README.md" })];
    const text = normalize(readme.text);
    return required
      .filter((phrase) => !text.includes(normalize(phrase)))
      .map((phrase) => finding("warning", "documentation-drift", `README missing current milestone phrase: ${phrase}`, { sourcePath: readme.path, phrase }));
  }

  function validateRequiredFields(records, rules) {
    const findings = [];
    records.forEach((record) => record.items.forEach((item) => {
      const id = idOf(item);
      const title = titleOf(item);
      if (!id) findings.push(finding("error", "required-fields", `${record.label}: record missing id-like field`, {path:record.path,item}));
      if (!title) findings.push(finding("error", "required-fields", `${record.label}: ${id || "record"} missing title-like field`));
      if (record.kind === "species") {
        const contract = rules.recordContracts.species;
        for (const field of contract.required) {
          if (item[field] == null || item[field] === "" || (field === "configurations" && !Array.isArray(item[field]))) findings.push(finding("error","required-fields", `${title} invalid or missing ${field}`,{path:record.path,id}));
        }
        if (Array.isArray(item.configurations) && !item.configurations.length && item.configurationStatus !== "pending") findings.push(finding("error","required-fields", `${title} has no configurations and is not marked pending`,{path:record.path,id}));
        for (const value of asArray(item.configurations)) if (!asArray(record.data.allowedValues?.configurations).includes(value)) findings.push(finding("error","required-fields", `${title} unknown configuration: ${value}`,{path:record.path,id}));
        if (!asArray(record.data.allowedValues?.alignments).includes(item.alignment)) findings.push(finding("error","required-fields", `${title} unknown alignment: ${item.alignment}`,{path:record.path,id}));
      }
      if (record.kind === "move" && !asArray(item.learnedBy).length) findings.push(finding("error", "required-fields", `${title} missing learnedBy`));
      if (record.kind === "ability" && !asArray(item.assignedTo).length) findings.push(finding("error", "required-fields", `${title} missing assignedTo`));
      if (record.kind === "typeChart" && asArray(record.data.configurations).includes(item)) {
        const known = new Set(record.data.configurations.map(x=>x.id));
        for (const field of rules.recordContracts.typeChart.configurationFields) {
          if (field === "id" ? !item.id : !Array.isArray(item[field])) findings.push(finding("error","required-fields", `${title} invalid or missing ${field}`,{path:record.path,id}));
          if (field !== "id") for (const target of asArray(item[field])) if (!known.has(target)) findings.push(finding("error","required-fields", `${title} unknown matchup target: ${target}`,{path:record.path,id,field}));
        }
      }
    }));
    return findings;
  }

  function validateDuplicateIds(model) {
    const findings = [];
    model.ids.forEach((owners, id) => {
      if (id === "*" || owners.length < 2) return;
      const activeOwners = owners.filter((owner) => owner.kind !== "knownGlobalId");
      const kinds = unique(activeOwners.map((owner) => owner.kind));
      if (activeOwners.length > 1 && kinds.length === 1) findings.push(finding("warning", "duplicate-ids", `Duplicate ${kinds[0]} id: ${id}`, activeOwners));
    });
    return findings;
  }

  function validateReferences(model) {
    return model.references
      .filter((ref) => !isReferenceAllowed(ref, model))
      .map((ref) => finding("warning", "cross-index-references", `${ref.ownerTitle} references unknown ${ref.field}: ${ref.target}`, ref));
  }

  function validateMechanicsGraph(records) {
    const findings = [];
    records.filter((record) => record.kind === "mechanicsGraph").forEach((record) => {
      const nodeIds = new Set();
      asArray(record.data.nodes).forEach(node => { if (!node.id || nodeIds.has(node.id)) findings.push(finding("error", "mechanics-graph-integrity", "Missing or duplicate graph node ID: " + node.id, {path:record.path,id:node.id})); nodeIds.add(node.id); });
      const edgeTypes = new Set(asArray(record.data.graphModel && record.data.graphModel.edgeTypes));
      asArray(record.data.edges).forEach((edge) => {
        if (!nodeIds.has(edge.source)) findings.push(finding("error", "mechanics-graph-integrity", `Graph edge source missing: ${edge.source}`, edge));
        if (!nodeIds.has(edge.target)) findings.push(finding("error", "mechanics-graph-integrity", `Graph edge target missing: ${edge.target}`, edge));
        if (!edgeTypes.has(edge.edgeType)) findings.push(finding("error", "mechanics-graph-integrity", `Graph edge type undeclared: ${edge.edgeType}`, edge));
      });
    });
    return findings;
  }

  function validateRuntime(records) {
    const findings = [];
    records.filter((record) => record.kind === "runtime").forEach((record) => {
      const targets = record.data.verificationTargets;
      if (!Array.isArray(targets)) findings.push(finding("error", "runtime-load-order", "Runtime verificationTargets must be an array", {path:record.path}));
      else {
        const seen = new Set();
        targets.forEach((target) => {
          if (typeof target !== "string" || !/^[A-Za-z_$][A-Za-z0-9_$:-]*$/.test(target)) findings.push(finding("error", "runtime-load-order", "Invalid runtime verification target", {path:record.path,target}));
          else if (seen.has(target)) findings.push(finding("warning", "runtime-load-order", "Duplicate runtime verification target: " + target, {path:record.path,target}));
          else seen.add(target);
        });
      }
      const modules = asArray(record.data.modules);
      const ids = new Set(modules.map((module) => module.id));
      modules.forEach((module, index) => {
        asArray(module.requires).forEach((req) => {
          const depIndex = modules.findIndex((candidate) => candidate.id === req);
          if (!ids.has(req)) findings.push(finding("error", "runtime-load-order", `${module.id} requires missing runtime module ${req}`, module));
          else if (depIndex > index) findings.push(finding("warning", "runtime-load-order", `${module.id} loads before dependency ${req}`, module));
        });
        if (!module.script) findings.push(finding("warning", "runtime-load-order", `${module.id} missing script path`, module));
      });
    });
    return findings;
  }

  function validateOrphans(records, model) {
    const referenced = new Set(model.references.map((ref) => resolveCanonicalId(ref.target, model) || ref.target));
    const ignoredKinds = new Set(["registry", "runtime", "modules", "script"]);
    const findings = [];
    records.forEach((record) => {
      if (ignoredKinds.has(record.kind)) return;
      record.items.forEach((item) => {
        const id = idOf(item);
        if (!id || referenced.has(id)) return;
        const status = String(item.status || "").toLowerCase();
        if (["planned", "pending", "design-seed", "locked", "active-foundation"].includes(status)) return;
        findings.push(finding("info", "orphan-detection", `${titleOf(item)} is not referenced by another indexed record`, { id, kind: record.kind, source: record.label, path: record.path }));
      });
    });
    return findings;
  }

  function buildKnowledgeCoverage(records, model) {
    const trackedKinds = ["species", "move", "ability", "lore", "sourceFile", "mechanicsGraph", "runtime"];
    return trackedKinds.map((kind) => {
      const items = records.filter((record) => record.kind === kind).flatMap((record) => record.items.map((item) => ({ record, item })));
      const total = items.length;
      const referenced = items.filter(({ item }) => model.reverseReferences.has(idOf(item))).length;
      const documented = items.filter(({ item }) => item.description || item.summary || item.notes || item.status).length;
      const withDependencies = items.filter(({ item }) => collectReferences({ kind, label: "coverage", id: "coverage", path: null }, item).length).length;
      const score = total ? Math.round(((referenced + documented + withDependencies) / (total * 3)) * 100) : null;
      return { kind, total, referenced, documented, withDependencies, score };
    });
  }

  function buildDependencyExplorer(model) {
    return model.references.map((ref) => {
      const targetId = resolveCanonicalId(ref.target, model);
      const targetSource = targetId ? model.sourceIndex.get(targetId) : null;
      return {
        from: ref.owner,
        fromTitle: ref.ownerTitle,
        fromKind: ref.ownerKind,
        field: ref.field,
        target: ref.target,
        resolvedTarget: targetId,
        source: ref.source,
        sourcePath: ref.sourcePath,
        targetSource: targetSource ? targetSource.label : null,
        targetPath: targetSource ? targetSource.path : null,
        status: targetId ? "resolved" : isReferenceAllowed(ref, model) ? "permitted-unverified" : "unresolved"
      };
    });
  }

  function reconcileProductionImports(edges, graph, inventory) {
    if (!Array.isArray(graph?.edges) || !Array.isArray(graph?.nodes) || !Array.isArray(inventory)) return edges;
    const paths = new Map(inventory.map(row=>[row.id,row.path]));
    const reachable = new Set(graph.nodes.filter(n=>n.status==="reachable").map(n=>n.url));
    const localPath = value => {const u=new URL(value,location.origin);return u.origin===location.origin?u.pathname:null;};
    const observed = new Set(graph.edges.filter(e=>reachable.has(e.from)&&reachable.has(e.to)).map(e=>JSON.stringify([localPath(e.from),localPath(e.to)])));
    return edges.map(edge=>{
      if(edge.status!=="permitted-unverified" || edge.sourcePath!=="/studio/databytesprites/source-files.production.json" || !paths.has(edge.from))return edge;
      if(!observed.has(JSON.stringify([paths.get(edge.from),edge.target])))return edge;
      return {...edge,status:"verified-file",targetPath:edge.target,verification:{status:"verified-file",reason:"production-static-import",executionVerified:false}};
    });
  }

  async function verifyDependencyFiles(edges, request = fetch) {
    const targets = [...new Set(edges.filter(e => e.status === "permitted-unverified" && /^\/(?!\/)[A-Za-z0-9_./-]+\.(json|png)$/i.test(e.target) && !e.target.split("/").includes("..")).map(e => e.target))];
    const evidence = new Map();
    async function probe(path) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await request(path, {cache:"no-store", redirect:"error", signal:controller.signal});
        if ([404,410].includes(response.status)) return {status:"unresolved",reason:"missing-file"};
        if (!response.ok) return {status:"permitted-unverified",reason:"http-"+response.status};
        if (/\.json$/i.test(path)) {
          const data = await response.json();
          if (!data || typeof data !== "object") return {status:"unresolved",reason:"invalid-json-document"};
        } else {
          const b = new Uint8Array(await response.arrayBuffer());
          if (b.length < 24 || ![137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v) || String.fromCharCode(...b.slice(12,16)) !== "IHDR") return {status:"unresolved",reason:"invalid-png-signature"};
        }
        return {status:"verified-file",reason:"content-checked"};
      } catch(error) {
        return {status:error instanceof SyntaxError?"unresolved":"permitted-unverified",reason:error instanceof SyntaxError?"invalid-json":"request-unavailable"};
      } finally { clearTimeout(timer); }
    }
    let cursor = 0;
    await Promise.all(Array.from({length:Math.min(4,targets.length)}, async () => {
      while(cursor < targets.length) { const path = targets[cursor++]; evidence.set(path, await probe(path)); }
    }));
    return edges.map(edge => edge.status === "permitted-unverified" && evidence.has(edge.target) ? {...edge,status:evidence.get(edge.target).status,targetPath:edge.target,verification:evidence.get(edge.target)} : edge);
  }

  function buildRepairSuggestions(findings) {
    return findings.map((item) => {
      const sourcePath = item.detail && (item.detail.sourcePath || item.detail.path || (typeof item.detail === "string" ? item.detail : null));
      const target = item.detail && item.detail.target;
      const base = { rule: item.rule, severity: item.severity, finding: item.message, sourcePath };
      if (item.rule === "documentation-drift") return { ...base, action: "Update README roadmap wording so it reflects the current Phase 1.2 diagnostics capabilities." };
      if (item.rule === "cross-index-references") return { ...base, action: `Add or rename an indexed record for "${target}" or update the referencing field to an existing ID.` };
      if (item.rule === "duplicate-ids") return { ...base, action: "Rename one duplicate ID and update every reference that points to the old ID." };
      if (item.rule === "orphan-detection") return { ...base, action: "Link this record from a lore, mechanics, runtime, move, or ability index, or mark it planned/design-seed if it is intentionally parked." };
      if (item.rule === "runtime-load-order") return { ...base, action: "Move required modules earlier in load-order.json and confirm every runtime module has a script path." };
      if (item.rule === "mechanics-graph-integrity") return { ...base, action: "Add the missing mechanics graph node or correct the edge source, target, or edgeType." };
      if (item.rule === "required-fields") return { ...base, action: "Add the missing required field to the source record so it can join the repository ID graph." };
      return { ...base, action: "Review the source file and reconcile it with the active validation rule." };
    });
  }

  function buildMilestoneStatus(report) {
    const hasDocumentationDrift = report.findings.some((item) => item.rule === "documentation-drift");
    return [
      { label: "Repository ID Graph", status: "active", detail: `${report.idCount} IDs indexed` },
      { label: "Cross-Index Validation", status: "active", detail: `${report.linkCount} links scanned` },
      { label: "Dependency Explorer", status: "active", detail: `${report.dependencyExplorer.length} source-aware edges` },
      { label: "Knowledge Coverage", status: "active", detail: `${report.coverageScore}% average coverage` },
      { label: "Repair Suggestions", status: "active", detail: `${report.repairSuggestions.length} suggested repairs` },
      { label: "Documentation Drift", status: hasDocumentationDrift ? "attention" : "active", detail: hasDocumentationDrift ? "README needs sync" : "README synced" }
    ];
  }

  function dedupeFindings(findings) { return unique(findings.map((item) => JSON.stringify(item))).map((item) => JSON.parse(item)); }
  function integrityScore(errors, warnings) { return Math.max(0, 100 - errors * 10 - warnings * 4); }
  function classify(findings, severity) { return findings.filter((finding) => finding.severity === severity).length; }

  function renderSummary(report) {
    const summary = document.getElementById("summary");
    if (!summary) return;
    summary.className = "grid md:grid-cols-4 xl:grid-cols-8 gap-4 mt-10";
    const cards = [["Registry integrity", report.healthScore + "%"], ["Sources", report.sources.length], ["Records", report.recordCount], ["IDs", report.idCount], ["Links", report.linkCount], ["Errors", report.errorCount], ["Warnings", report.warningCount], ["Knowledge metadata", report.coverageScore + "%"]];
    summary.innerHTML = cards.map(([label, value]) => `<div class="rounded-2xl border border-white/10 bg-[#2C3E50] p-5"><p class="text-gray-300 text-sm">${label}</p><strong class="text-3xl text-[#FFD700]">${value}</strong></div>`).join("");
  }

  function renderCoverage(report) {
    const rows = report.coverage.map((item) => `<tr class="border-t border-white/10"><td class="py-2 pr-4 text-[#FFD700]">${escapeHtml(item.kind)}</td><td class="py-2 pr-4">${item.total}</td><td class="py-2 pr-4">${item.referenced}</td><td class="py-2 pr-4">${item.documented}</td><td class="py-2 pr-4">${item.withDependencies}</td><td class="py-2">${item.score === null ? "Not measured" : item.score + "%"}</td></tr>`).join("");
    return `<article class="rounded-2xl border border-white/10 bg-black/25 p-5"><p class="text-xs uppercase tracking-wide text-[#FFD700]">Repository Health Dashboard</p><h2 class="text-2xl font-bold text-[#FFD700] mt-1">Knowledge Coverage</h2><p class="text-gray-300 mt-3">Coverage scores blend references, documentation/status fields, and dependency metadata for each indexed kind.</p><div class="overflow-x-auto mt-4"><table class="w-full text-sm text-left"><thead class="text-gray-300"><tr><th class="py-2 pr-4">Kind</th><th class="py-2 pr-4">Total</th><th class="py-2 pr-4">Referenced</th><th class="py-2 pr-4">Documented</th><th class="py-2 pr-4">Linked</th><th class="py-2">Score</th></tr></thead><tbody>${rows}</tbody></table></div></article>`;
  }

  function renderDependencyExplorer(report) {
    const items = report.dependencyExplorer.slice(0, 20).map((edge) => `<li class="mb-2"><span class="text-[#FFD700]">${escapeHtml(edge.fromTitle)}</span> <span class="text-gray-400">${escapeHtml(edge.field)}</span> → <span class="${edge.status === "resolved" ? "text-emerald-200" : "text-red-200"}">${escapeHtml(edge.target)}</span><span class="text-gray-500"> ${edge.targetSource ? `(${escapeHtml(edge.targetSource)})` : `(${escapeHtml(edge.status)})`}</span></li>`).join("");
    return `<article class="rounded-2xl border border-white/10 bg-black/25 p-5"><p class="text-xs uppercase tracking-wide text-[#FFD700]">Dependency Explorer</p><h2 class="text-2xl font-bold text-[#FFD700] mt-1">Cross-Index Edges</h2><p class="text-gray-300 mt-3">Source-aware links generated from runtime requirements, move/ability ownership, lore relations, assets, dex refs, and mechanics graph edges.</p><ul class="mt-4 text-sm">${items || "<li>No dependency edges found.</li>"}</ul></article>`;
  }

  function renderRepairSuggestions(report) {
    const items = report.repairSuggestions.slice(0, 12).map((item) => `<li class="mb-3"><p class="font-bold text-white">${escapeHtml(item.finding)}</p><p class="text-gray-300">${escapeHtml(item.action)}</p>${item.sourcePath ? `<p class="text-xs text-gray-500 mt-1">Source: ${escapeHtml(item.sourcePath)}</p>` : ""}</li>`).join("");
    return `<article class="rounded-2xl border border-white/10 bg-black/25 p-5"><p class="text-xs uppercase tracking-wide text-[#FFD700]">Actionable Diagnostics</p><h2 class="text-2xl font-bold text-[#FFD700] mt-1">Repair Suggestions</h2><ul class="mt-4 text-sm list-disc ml-5">${items || "<li>No repair suggestions needed.</li>"}</ul></article>`;
  }

  function renderMilestoneStatus(report) {
    const cards = report.milestones.map((item) => `<div class="rounded-xl border ${item.status === "active" ? "border-emerald-300/30 bg-emerald-950/20" : "border-yellow-300/40 bg-yellow-950/20"} p-4"><p class="text-xs uppercase tracking-wide text-gray-400">${escapeHtml(item.status)}</p><h3 class="font-bold text-white mt-1">${escapeHtml(item.label)}</h3><p class="text-sm text-gray-300 mt-2">${escapeHtml(item.detail)}</p></div>`).join("");
    return `<article class="lg:col-span-2 rounded-2xl border border-white/10 bg-black/25 p-5"><p class="text-xs uppercase tracking-wide text-[#FFD700]">Phase 1.2 Milestone</p><h2 class="text-2xl font-bold text-[#FFD700] mt-1">Repository Integrity Systems</h2><div class="grid md:grid-cols-3 gap-3 mt-4">${cards}</div></article>`;
  }

  function renderSources(report) {
    const output = document.getElementById("diagnostics");
    if (!output) return;
    const grouped = ["error", "warning", "info"].map((severity) => {
      const items = report.findings.filter((finding) => finding.severity === severity);
      if (!items.length) return "";
      return `<section class="mt-5"><h3 class="text-lg font-bold text-[#FFD700]">${severity.toUpperCase()} Findings</h3><ul class="mt-3 text-sm text-gray-100 list-disc ml-5">${items.map((item) => `<li class="mb-2"><span class="text-gray-300">${escapeHtml(item.rule)}</span>: ${escapeHtml(item.message)}</li>`).join("")}</ul></section>`;
    }).join("");
    const sourceCards = report.sources.map((item) => `<article class="rounded-2xl border ${item.ok ? "border-emerald-300/40 bg-emerald-950/20" : "border-red-400/50 bg-red-950/30"} p-5"><p class="text-[#FFD700] text-xs uppercase tracking-wide">${escapeHtml(item.kind)}</p><h2 class="text-xl font-bold mt-1">${escapeHtml(item.label)}</h2><p class="text-gray-300 text-sm mt-3">${escapeHtml(item.path)}</p><p class="text-gray-400 text-xs mt-2">Records: ${item.count} • ${item.ms}ms</p>${item.ok ? "<p class=\"text-emerald-200 text-sm mt-4\">Loaded.</p>" : `<p class="text-red-200 text-sm mt-4">${escapeHtml(item.error)}</p>`}</article>`).join("");
    const lead = report.findings.length ? grouped : "<p class=\"text-emerald-200 mt-4\">No repository integrity findings.</p>";
    output.innerHTML = `<article class="lg:col-span-2 rounded-2xl border border-white/10 bg-black/25 p-5"><p class="text-xs uppercase tracking-wide text-[#FFD700]">Phase 1.2</p><h2 class="text-2xl font-bold text-[#FFD700] mt-1">Repository Integrity Report</h2><p class="text-gray-300 mt-3">Engine ${ENGINE_VERSION} validates source availability, required fields, cross-index references, mechanics graph edges, runtime load order, duplicate IDs, orphan records, knowledge coverage, documentation drift, and actionable repair paths.</p>${lead}</article>${renderMilestoneStatus(report)}${renderCoverage(report)}${renderSpeciesCoverage(report)}${renderDependencyExplorer(report)}${renderRepairSuggestions(report)}${sourceCards}`;
  }

  async function loadSource(source) {
    const started = performance.now();
    try {
      if (source.collection === "file") {
        const text = await fetchText(source.path);
        return { ...source, ok: true, count: 1, ms: Math.round(performance.now() - started), data: null, items: [], text };
      }
      const data = await fetchJson(source.path);
      const items = getCollection(data, source.collection).filter(item => !["historical-review","historical-reference"].includes(item?.status) && item?.verification !== "git-history-only");
      return { ...source, ok: true, count: items.length, ms: Math.round(performance.now() - started), data, items };
    } catch (error) {
      return { ...source, ok: false, count: 0, ms: Math.round(performance.now() - started), data: null, items: [], error: String(error) };
    }
  }

  function measureProductionCoverage(graph, inventory) {
    if (!graph || !Array.isArray(graph.entries) || !graph.entries.length || !Array.isArray(graph.nodes) || !Array.isArray(inventory)) return {status:"unavailable",executionVerified:false,exclusiveOwnershipVerified:false};
    const path = value => {const url=new URL(value,location.origin);return url.origin===location.origin?url.pathname:url.origin+url.pathname;};
    const entries=graph.entries.map(e=>({...e,path:path(e.url)}));
    const registered=inventory.filter(e=>e.fileType==="entry-script");
    const known=new Set(registered.map(e=>e.path)), observed=new Set(entries.map(e=>e.path)), allKnown=new Set(inventory.map(e=>e.path));
    const transitive=[...new Set(graph.nodes.map(n=>path(n.url)))].filter(p=>!observed.has(p));
    const missing=[...observed].filter(p=>!known.has(p)), obsolete=[...known].filter(p=>!observed.has(p));
    const orderMismatches=entries.flatMap((e,i)=>{const row=registered.find(r=>r.path===e.path);return row && row.documentOrder!==i+1?[e.path]:[];});
    const modeMismatches=entries.filter(e=>registered.some(r=>r.path===e.path && r.mode!==e.mode)).map(e=>e.path);
    const percent=(n,d)=>d?Math.round(100*n/d):null;
    return {status:"measured",directEntryCount:observed.size,registeredEntryCount:known.size,directEntryCoverage:percent(observed.size-missing.length,observed.size),missing,obsolete,orderMismatches,modeMismatches,duplicateRegisteredEntries:registered.length-known.size,duplicateObservedEntries:entries.length-observed.size,transitiveCount:transitive.length,transitiveInventoryCoverage:percent(transitive.filter(p=>allKnown.has(p)).length,transitive.length),unregisteredTransitive:transitive.filter(p=>!allKnown.has(p)),staticReachability:percent(graph.nodes.filter(n=>n.status==="reachable").length,graph.nodes.length),executionVerified:false,exclusiveOwnershipVerified:false};
  }

  function measureSpeciesCoverage(registry, production) {
    if (!registry || !Array.isArray(registry.species) || !Array.isArray(production)) return {status:"unavailable"};
    const species=registry.species, ids=new Set(species.map(s=>s.id)), live=new Map(production.map(s=>[s.id,s]));
    const fields=["name","dex","alignments","configurations","version","classification","description","rarity"];
    const filled=v=>Array.isArray(v)?v.length>0:typeof v==="string"?v.trim().length>0:v!=null;
    const fieldCoverage=Object.fromEntries(fields.map(k=>[k,species.filter(s=>filled(s[k])).length]));
    const linked=new Set(), invalidReferences=[];
    const check=(id,ref)=>{if(ids.has(id))linked.add(id);else invalidReferences.push({id,ref});};
    for(const c of asArray(registry.collections))for(const id of asArray(c.members))check(id,c.id);
    for(const rel of asArray(registry.relationships))for(const id of [rel.from,rel.to])check(id,rel.id);
    for(const u of asArray(registry.upgrades))for(const e of [...asArray(u.inputs),...asArray(u.outputs)])check(e.speciesId,u.id);
    return {status:"measured",sourceVersion:registry.sourceVersion,target:128,total:species.length,uniqueIds:ids.size,fieldCoverage,creativeComplete:species.filter(s=>fields.filter(k=>k!=="rarity").every(k=>filled(s[k]))).length,productionCatalogCount:production.length,matchedProduction:species.filter(s=>live.has(s.id)).length,missingProductionIds:production.filter(s=>!ids.has(s.id)).map(s=>s.id),unimplementedIds:species.filter(s=>!live.has(s.id)).map(s=>s.id),collectionCount:asArray(registry.collections).length,relationshipCount:asArray(registry.relationships).length,upgradeCount:asArray(registry.upgrades).length,linkedSpecies:linked.size,invalidReferences,productionMetadata:{spriteDeclared:species.filter(s=>filled(live.get(s.id)?.sprite)).length,battleStatsDeclared:species.filter(s=>filled(live.get(s.id)?.battleStats)).length},executionVerified:false,gameplayReadinessVerified:false};
  }
  function renderSpeciesCoverage(report) {
    const s=report.speciesCoverage;
    if(!s||s.status!=="measured")return '<article class="rounded-2xl border border-white/10 p-5"><h2 class="text-xl font-bold">Generation I Coverage</h2><p>Canonical coverage unavailable.</p></article>';
    const u=report.versionUpgradeAudit;
    const upgradeSummary=u?.status==="measured" ? '<p class="mt-2">Version Upgrade audit: '+u.summary.retainedXpEdges+' retained XP paths • '+u.summary.blockedXpEdges+' conflicting path blocked • '+u.summary.proposedRules+' explicit rules • '+u.summary.confirmedCanonRequirements+' with confirmed requirements • '+u.summary.activatedProposedRules+' active special rule(s) • '+u.summary.implementedDisabledBranchRules+' implemented draft branch rules • '+u.summary.implementedDisabledMaterialRules+' implemented draft material rule (all disabled).</p>' : '<p class="mt-2">Version Upgrade audit unavailable.</p>';
    const p=report.canonicalProgression;
    const progressionSummary=p?.status==="measured" ? '<p class="mt-2">V31 canon: Bytecoins = currency • DataByteCoins = containers • Bytes = experience. Single source 100%; dual sources 50/50. Byte attribution and Landline combination implemented; Chickandidate trial branches and FrigiDjinn material trial implemented but disabled pending production endpoints and balance.</p>' : '<p class="mt-2">Canonical progression verification unavailable or invalid.</p>';
    const g=report.speciesGameplayAudit;
    const gameplaySummary=g?.status==="measured" ? '<p class="mt-2">Species gameplay data audit: '+g.summary.declaredBattleStats+'/'+g.summary.productionSpecies+' declared stats • '+g.summary.explicitSpeciesMoveCoverage+' with species-assigned moves • '+g.summary.defaultStatProfile+' default stat profiles • '+g.summary.runtimeStageMismatches+' Version-stage mismatches • '+g.summary.moveAboveCanonicalVersion+' with above-Version moves • '+g.summary.normalizedStability+' normalized stability values • '+g.summary.exactCodeEncounterVerified+' exact code encounter checks (isolated unlocked fixture). <a class="underline" href="/studio/databytesprites/species-gameplay-audit.json">Full per-species audit</a>.</p>' : '<p class="mt-2">Species gameplay data audit unavailable.</p>';
    const rows=Object.entries(s.fieldCoverage).map(([k,v])=>'<li>'+escapeHtml(k)+': '+v+'/'+s.total+'</li>').join("");
    return '<article class="rounded-2xl border border-white/10 bg-black/25 p-5"><h2 class="text-2xl font-bold text-[#FFD700]">Generation I Coverage</h2><p>Source: '+escapeHtml(s.sourceVersion||'unknown')+'</p><p>Creative metadata: '+s.creativeComplete+'/'+s.target+'; production catalog matches: '+s.matchedProduction+'/'+s.total+'.</p><ul class="mt-3 text-sm">'+rows+'</ul><p class="mt-3">Collections: '+s.collectionCount+' • Relationships: '+s.relationshipCount+' • Explicit upgrades: '+s.upgradeCount+' • Invalid references: '+s.invalidReferences.length+'</p>'+upgradeSummary+progressionSummary+gameplaySummary+'<p class="mt-2">Linked species: '+s.linkedSpecies+'/'+s.total+' • Sprite declarations: '+s.productionMetadata.spriteDeclared+' • Battle stats declarations: '+s.productionMetadata.battleStatsDeclared+'</p><p class="text-gray-400 text-sm mt-2">Catalog presence and metadata are not proof of gameplay readiness or asset validity.</p></article>';
  }
  async function initValidationEngine() {
    const [sourceRegistry, rules] = await Promise.all([fetchJson(SOURCE_REGISTRY), fetchJson(RULES_MANIFEST)]);
    const sources = await Promise.all(asArray(sourceRegistry.sources).filter(source => source.verification !== "git-history-only" && source.scope !== "historical-review").map(loadSource));
    const loaded = sources.filter((source) => source.ok && source.data);
    const model = buildRepositoryModel(loaded, rules);
    let productionSource;
    try {
      if (!window.VoltanProductionRuntime) throw new Error("Production inspector unavailable");
      const graph = await window.VoltanProductionRuntime.inspect();
      const unchecked = graph.nodes.filter(n=>n.status!=="reachable").length;
      productionSource = {...graph,status:graph.failures.length||graph.duplicateEntries.length||graph.animationAssets?.status==="failed"||graph.systems?.some(s=>s.status==="review-required")?"failed":!graph.entries.length||unchecked?"incomplete":"passed",reachableCount:graph.nodes.filter(n=>n.status==="reachable").length};
    } catch(error) {
      productionSource = {status:"unavailable",error:String(error),executionVerified:false};
    }

    const dependencyExplorer = reconcileProductionImports(await verifyDependencyFiles(buildDependencyExplorer(model)), productionSource, loaded.find(s=>s.id==="production-source-files")?.data?.sourceFiles);
    const fileFindings = [...new Map(dependencyExplorer.filter(e=>e.verification && e.status === "unresolved").map(e=>[e.target,e])).values()].map(e=>finding("warning","cross-index-references",`File reference failed verification: ${e.target}`,{target:e.target,path:e.sourcePath,verification:e.verification}));
    const findings = dedupeFindings([...fileFindings, ...validateAvailability(sources), ...validateSchema(loaded), ...validateDocumentationDrift(sources, rules), ...validateRequiredFields(loaded, rules), ...validateDuplicateIds(model), ...validateReferences(model), ...validateMechanicsGraph(loaded), ...validateRuntime(loaded), ...validateOrphans(loaded, model)]);
    const coverage = buildKnowledgeCoverage(loaded, model);
    const repairSuggestions = buildRepairSuggestions(findings);
    const errorCount = classify(findings, "error");
    const warningCount = classify(findings, "warning");
    const infoCount = classify(findings, "info");
    const recordCount = sources.reduce((sum, source) => sum + source.count, 0);
    const measured = coverage.filter(item => item.total > 0);
    const coverageScore = measured.length ? Math.round(measured.reduce((sum, item) => sum + item.score, 0) / measured.length) : 0;
    const legacyHealthScore = Math.max(0, Math.round(100 - errorCount * 10 - warningCount * 4 - infoCount - Math.max(0, 100 - coverageScore) * 0.15));
    const healthScore = integrityScore(errorCount, warningCount);
    latestReport = { scope: 'production-studio-registry', executionVerified: false, generatedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION, rulesVersion: rules.schemaVersion, healthScore, scoringVersion:"integrity-v2", legacyHealthScore, coverageScore, errorCount, warningCount, infoCount, recordCount, idCount: model.ids.size, linkCount: model.references.length, sources, findings, coverage, dependencyExplorer, repairSuggestions };
    let canonicalRegistry;
    try {
      const [registry, production] = await Promise.all([fetchJson(rules.canonicalProgression.registry),fetchJson("/three-battle/data/species.json")]);
      canonicalRegistry=registry;
      latestReport.speciesCoverage = measureSpeciesCoverage(registry,production.species);
    } catch(error) { latestReport.speciesCoverage = {status:"unavailable",error:String(error)}; }
    // Separate static audit from creative coverage; it never certifies execution.
    try {
      const audit = await fetchJson(rules.canonicalProgression.audit);
      if (audit.scope !== "production-static-upgrade-audit" || audit.executionVerified !== false || !audit.summary || !Array.isArray(audit.runtimeEdges) || !Array.isArray(audit.proposedRules)) throw Error("Invalid Version Upgrade audit");
      latestReport.versionUpgradeAudit = {status:"measured",...audit};
      if (latestReport.speciesCoverage?.status === "measured") latestReport.speciesCoverage.versionUpgradeAudit = latestReport.versionUpgradeAudit;
    } catch(error) { latestReport.versionUpgradeAudit = {status:"unavailable",error:String(error),executionVerified:false}; }
    // Match the deterministic audit against its source, not a separately maintained rule table.
    const canonicalAudit=latestReport.versionUpgradeAudit;
    const progression=canonicalRegistry?.progression;
    const authoredRules=canonicalRegistry?.upgrades;
    const matched=canonicalAudit?.status==="measured" && canonicalRegistry?.sourceVersion===rules.canonicalProgression?.sourceVersion && canonicalAudit.sourceVersion===canonicalRegistry.sourceVersion && progression?.executionEnabled===false && JSON.stringify(progression)===JSON.stringify(canonicalAudit.progression) && Array.isArray(authoredRules) && authoredRules.length===canonicalAudit.proposedRules.length && authoredRules.every((rule,i)=>rule.executionEnabled===(rule.id==="landline-octocable")&&Object.keys(rule).every(k=>JSON.stringify(rule[k])===JSON.stringify(canonicalAudit.proposedRules[i][k])));
    latestReport.canonicalProgression={status:matched?"measured":"unavailable-or-mismatch",sourceVersion:canonicalRegistry?.sourceVersion??null,progression:progression??null,staticAuditMatches:Boolean(matched),executionVerified:false};
    if(latestReport.speciesCoverage?.status==="measured")latestReport.speciesCoverage.canonicalProgression=latestReport.canonicalProgression;
    try {
      const g=await fetchJson(rules.speciesGameplayAudit.path), rows=g.records, summary=g.summary;
      if(g.scope!==rules.speciesGameplayAudit.scope || g.executionVerified!==false || g.gameplayReadinessVerified!==false || g.sourceVersion!==canonicalRegistry?.sourceVersion || !Array.isArray(rows) || rows.length!==summary?.productionSpecies || new Set(rows.map(r=>r.id)).size!==rows.length || summary.productionSpecies!==latestReport.speciesCoverage?.matchedProduction || !rows.every(r=>canonicalRegistry.species.some(s=>s.id===r.id&&s.dex===r.dex)))throw Error("Invalid or stale species gameplay audit");
      latestReport.speciesGameplayAudit={status:"measured",...g};
    }catch(error){latestReport.speciesGameplayAudit={status:"unavailable",error:String(error),executionVerified:false};}
    latestReport.productionSource = {status:"pending",executionVerified:false};
    latestReport.milestones = buildMilestoneStatus(latestReport);
    window.VOLTAN_VALIDATION_REPORT = latestReport;
    renderSummary(latestReport);
    renderSources(latestReport);
    const report = latestReport;
    report.productionSource = productionSource;
    const inventory = loaded.find(s=>s.id==="production-source-files");
    report.productionCoverage = measureProductionCoverage(report.productionSource, inventory?.data?.sourceFiles);
    const panel=document.getElementById("productionValidationStatus");
    if(panel){const result=report.productionSource;panel.textContent="Static source check: "+result.status+(result.nodes?" — "+result.reachableCount+"/"+result.nodes.length+" reachable; "+result.edges.length+" unique import relationships; "+result.failures.length+" failed requests; "+result.duplicateEntries.length+" duplicate entries.":" — "+(result.error||""))+" Gameplay execution not verified.";}
    document.dispatchEvent(new CustomEvent("studio:production-validation-ready",{detail:report.productionSource}));
  }

  function wireCopyButton() {
    const copyButton = document.getElementById("copyReport");
    if (!copyButton || window.VoltanMasterReportBridge) return;
    copyButton.addEventListener("click", async () => {
      await navigator.clipboard.writeText(JSON.stringify(latestReport || window.VOLTAN_VALIDATION_REPORT || {}, null, 2));
      copyButton.textContent = "Copied";
      window.setTimeout(() => { copyButton.textContent = "Copy Report Text"; }, 1800);
    });
  }

  window.VoltnValidationEngine = { init: initValidationEngine, version: ENGINE_VERSION, integrityScore, verifyDependencyFiles, measureProductionCoverage, measureSpeciesCoverage };
  window.VoltanValidationEngine = window.VoltnValidationEngine;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { wireCopyButton(); initValidationEngine(); });
  else { wireCopyButton(); initValidationEngine(); }
})();
