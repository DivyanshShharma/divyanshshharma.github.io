// Reads a Power BI project (PBIP: TMDL or model.bim, plus PBIR or legacy report.json) into a plain model object.
// Shared by Dashboard Doc & QA Studio and Performance Doctor.
const PBIP = (() => {
  const unq = s => { s = (s || "").trim(); return s.startsWith("'") && s.endsWith("'") ? s.slice(1, -1).replace(/''/g, "'") : s; };
  const indentOf = line => { const m = line.match(/^[\t ]*/)[0]; return (m.match(/\t/g) || []).length + Math.floor((m.match(/ /g) || []).length / 4); };
  const NAME = "('(?:[^']|'')+'|[^\\s=']+)";

  function splitRef(s) { // "'Fact Usage'.'school code'" or Fact.col
    const m = s.trim().match(/^('(?:[^']|'')+'|[^.]+)\.(.+)$/);
    return m ? { table: unq(m[1]), column: unq(m[2]) } : { table: "", column: unq(s) };
  }

  // Collect an object's body: expression (single or multi-line) and its key: value properties.
  function readBlock(lines, i, baseIndent, rhs) {
    let expr = (rhs || "").trim(), props = {}, j = i + 1;
    if (expr === "```" || (expr === "" && j < lines.length && indentOf(lines[j]) >= baseIndent + 2) || expr.startsWith("```")) {
      const fenced = expr.startsWith("```"); const buf = [];
      if (fenced && expr.length > 3) buf.push(expr.slice(3));
      for (; j < lines.length; j++) {
        const l = lines[j];
        if (fenced) { if (l.trim() === "```") { j++; break; } buf.push(l); continue; }
        if (l.trim() === "") { buf.push(""); continue; }
        if (indentOf(l) < baseIndent + 2) break;
        buf.push(l);
      }
      const minInd = Math.min(...buf.filter(x => x.trim()).map(indentOf));
      expr = buf.map(x => x.replace(new RegExp(`^[\\t ]{0,${minInd}}`), "")).join("\n").trim();
    }
    for (; j < lines.length; j++) {
      const l = lines[j]; if (l.trim() === "") continue;
      const ind = indentOf(l); if (ind <= baseIndent) break;
      if (ind === baseIndent + 1) {
        const kv = l.trim().match(/^([A-Za-z]+)\s*:\s*(.*)$/);
        if (kv) props[kv[1]] = kv[2].trim();
        else if (/^[A-Za-z]+$/.test(l.trim())) props[l.trim()] = true;
      }
    }
    return { expr, props, next: j };
  }

  function parseTmdlTable(text, model) {
    const lines = text.replace(/\r/g, "").split("\n");
    let table = null, desc = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], t = raw.trim(), ind = indentOf(raw);
      if (t.startsWith("///")) { desc.push(t.slice(3).trim()); continue; }
      let m;
      if (ind === 0 && (m = t.match(/^table\s+(.+)$/))) {
        table = { name: unq(m[1]), measures: [], columns: [], partitions: [], hidden: false, description: desc.join(" ") };
        const b = readBlock(lines, i, 0, ""); table.hidden = !!b.props.isHidden; model.tables.push(table); desc = []; continue;
      }
      if (!table) { desc = []; continue; }
      if ((m = t.match(new RegExp(`^measure\\s+${NAME}\\s*=\\s*(.*)$`)))) {
        const b = readBlock(lines, i, ind, m[2]);
        table.measures.push({ name: unq(m[1]), table: table.name, expression: b.expr, formatString: b.props.formatString || "", displayFolder: b.props.displayFolder || "", hidden: !!b.props.isHidden, description: desc.join(" ") });
        i = b.next - 1; desc = []; continue;
      }
      if ((m = t.match(new RegExp(`^column\\s+${NAME}\\s*(?:=\\s*(.*))?$`)))) {
        const calc = m[2] !== undefined;
        const b = readBlock(lines, i, ind, calc ? m[2] : "");
        table.columns.push({ name: unq(m[1]), table: table.name, dataType: b.props.dataType || "", calculated: calc, expression: calc ? b.expr : "", hidden: !!b.props.isHidden, sortByColumn: b.props.sortByColumn ? unq(b.props.sortByColumn) : "", description: desc.join(" ") });
        i = b.next - 1; desc = []; continue;
      }
      if ((m = t.match(new RegExp(`^partition\\s+${NAME}\\s*=\\s*(\\w+)`)))) {
        const b = readBlock(lines, i, ind, "");
        let src = ""; const si = lines.slice(i + 1, b.next).findIndex(l => /^\s*source\s*=/.test(l));
        if (si >= 0) src = lines.slice(i + 1 + si, b.next).join("\n").replace(/^\s*source\s*=\s*/, "").trim();
        table.partitions.push({ name: unq(m[1]), kind: m[2], mode: b.props.mode || "", source: src });
        i = b.next - 1; desc = []; continue;
      }
      if (t && !t.startsWith("///")) desc = [];
    }
  }

  function parseTmdlRelationships(text, model) {
    const lines = text.replace(/\r/g, "").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].trim().match(/^relationship\s+(.+)$/); if (!m || indentOf(lines[i]) !== 0) continue;
      const b = readBlock(lines, i, 0, "");
      const f = splitRef(b.props.fromColumn || ""), to = splitRef(b.props.toColumn || "");
      model.relationships.push({ from: f, to, bothDirections: /both/i.test(b.props.crossFilteringBehavior || ""), active: !(b.props.isActive === "false"), manyToMany: /many/i.test(b.props.fromCardinality || "") && /many/i.test(b.props.toCardinality || "") });
      i = b.next - 1;
    }
  }

  function parseBim(json, model) {
    const m = json.model || json;
    const ex = e => Array.isArray(e) ? e.join("\n") : (e || "");
    (m.tables || []).forEach(t => model.tables.push({
      name: t.name, hidden: !!t.isHidden, description: ex(t.description),
      measures: (t.measures || []).map(x => ({ name: x.name, table: t.name, expression: ex(x.expression), formatString: x.formatString || "", displayFolder: x.displayFolder || "", hidden: !!x.isHidden, description: ex(x.description) })),
      columns: (t.columns || []).filter(c => c.type !== "rowNumber").map(c => ({ name: c.name, table: t.name, dataType: c.dataType || "", calculated: c.type === "calculated", expression: ex(c.expression), hidden: !!c.isHidden, sortByColumn: c.sortByColumn || "", description: ex(c.description) })),
      partitions: (t.partitions || []).map(p => ({ name: p.name, kind: p.source?.type || "", mode: p.mode || "", source: ex(p.source?.expression || p.source?.query) }))
    }));
    (m.relationships || []).forEach(r => model.relationships.push({ from: { table: r.fromTable, column: r.fromColumn }, to: { table: r.toTable, column: r.toColumn }, bothDirections: r.crossFilteringBehavior === "bothDirections", active: r.isActive !== false, manyToMany: r.fromCardinality === "many" && r.toCardinality === "many" }));
    model.autoDateTime = (m.annotations || []).some(a => a.name === "__PBI_TimeIntelligenceEnabled" && String(a.value) === "1");
  }

  // Walk any report JSON and collect field references (Measure / Column / Aggregation / queryRef).
  function collectFields(obj, out, aliases = {}) {
    if (!obj || typeof obj !== "object") return;
    if (Array.isArray(obj.From)) obj.From.forEach(f => { if (f && f.Name && f.Entity) aliases[f.Name] = f.Entity; });
    for (const kind of ["Measure", "Column"]) {
      const f = obj[kind];
      if (f && typeof f === "object" && f.Property && f.Expression && f.Expression.SourceRef) {
        const sr = f.Expression.SourceRef; const ent = sr.Entity || aliases[sr.Source];
        if (ent) out.push({ kind: kind.toLowerCase(), table: ent, name: f.Property });
      }
    }
    for (const k in obj) if (obj[k] && typeof obj[k] === "object") collectFields(obj[k], out, aliases);
  }
  const dedupe = arr => { const s = new Set(); return arr.filter(f => { const k = f.kind + "|" + f.table + "|" + f.name; if (s.has(k)) return false; s.add(k); return true; }); };
  function findTitle(obj) {
    let t = ""; (function w(o) { if (t || !o || typeof o !== "object") return; if (o.title && Array.isArray(o.title)) { const v = JSON.stringify(o.title).match(/"Value":"'((?:[^'\\]|\\.)*)'"/); if (v) { t = v[1]; return; } } for (const k in o) w(o[k]); })(obj);
    return t;
  }

  function parsePbirVisual(json) {
    const v = json.visual || {}; const fields = [];
    collectFields(v.query || {}, fields); const filters = []; collectFields(json.filterConfig || {}, filters);
    return { id: json.name || "", type: v.visualType || (json.visualGroup ? "group" : "unknown"), title: findTitle(v), fields: dedupe(fields), filterFields: dedupe(filters) };
  }

  function parseLegacyReport(json, report) {
    (json.sections || []).forEach(s => {
      const page = { name: s.displayName || s.name, visuals: [] };
      (s.visualContainers || []).forEach(vc => {
        let cfg = {}; try { cfg = JSON.parse(vc.config || "{}"); } catch (e) {}
        const sv = cfg.singleVisual || {}; const fields = [];
        collectFields(sv.prototypeQuery || {}, fields);
        (JSON.stringify(sv.projections || {}).match(/"queryRef":"([^"]+)"/g) || []).forEach(q => {
          const r = q.slice(12, -1); const i = r.indexOf(".");
          if (i > 0 && !/\(/.test(r)) fields.push({ kind: "unknown", table: r.slice(0, i), name: r.slice(i + 1) });
        });
        let filt = []; try { collectFields(JSON.parse(vc.filters || "[]"), filt); } catch (e) {}
        if (sv.visualType) page.visuals.push({ id: cfg.name || "", type: sv.visualType, title: findTitle(sv.vcObjects || {}), fields: dedupe(fields), filterFields: dedupe(filt) });
      });
      report.pages.push(page);
    });
  }

  // files: [{path, text}]
  function parse(files) {
    const model = { tables: [], relationships: [], autoDateTime: false }, report = { pages: [] };
    const byPath = p => files.filter(f => p.test(f.path.replace(/\\/g, "/")));
    const bim = byPath(/model\.bim$/)[0];
    if (bim) { try { parseBim(JSON.parse(bim.text), model); } catch (e) { throw new Error("model.bim could not be read: " + e.message); } }
    else {
      byPath(/\/tables\/[^/]+\.tmdl$/).forEach(f => parseTmdlTable(f.text, model));
      byPath(/relationships\.tmdl$/).forEach(f => parseTmdlRelationships(f.text, model));
      const mt = byPath(/\/model\.tmdl$/)[0]; if (mt) model.autoDateTime = /__PBI_TimeIntelligenceEnabled\s*=\s*1/.test(mt.text);
    }
    if (model.tables.some(t => /^(LocalDateTable_|DateTableTemplate_)/.test(t.name))) model.autoDateTime = true;

    const pages = {};
    byPath(/\/pages\/[^/]+\/page\.json$/).forEach(f => {
      const id = f.path.replace(/\\/g, "/").match(/\/pages\/([^/]+)\/page\.json$/)[1];
      let j = {}; try { j = JSON.parse(f.text); } catch (e) {}
      pages[id] = { name: j.displayName || id, order: 0, visuals: [] };
    });
    const po = byPath(/\/pages\/pages\.json$/)[0];
    if (po) { try { (JSON.parse(po.text).pageOrder || []).forEach((id, i) => { if (pages[id]) pages[id].order = i; }); } catch (e) {} }
    byPath(/\/pages\/[^/]+\/visuals\/[^/]+\/visual\.json$/).forEach(f => {
      const id = f.path.replace(/\\/g, "/").match(/\/pages\/([^/]+)\/visuals\//)[1];
      try { const v = parsePbirVisual(JSON.parse(f.text)); if (pages[id] && v.type !== "group") pages[id].visuals.push(v); } catch (e) {}
    });
    report.pages = Object.values(pages).sort((a, b) => a.order - b.order);
    if (!report.pages.length) {
      const legacy = byPath(/\.Report\/report\.json$|(^|\/)report\.json$/)[0];
      if (legacy) { try { parseLegacyReport(JSON.parse(legacy.text), report); } catch (e) {} }
    }
    return enrich(model, report);
  }

  // Dependencies, usage, unused objects.
  function enrich(model, report) {
    const measures = model.tables.flatMap(t => t.measures);
    const mByName = new Map(measures.map(m => [m.name.toLowerCase(), m]));
    const tableNames = new Set(model.tables.map(t => t.name.toLowerCase()));
    const colKey = (t, c) => (t + "|" + c).toLowerCase();
    const allCols = new Map(model.tables.flatMap(t => t.columns.map(c => [colKey(t.name, c.name), c])));
    const refRe = /('(?:[^']|'')+'|[A-Za-z_][\w.]*)?\[([^\]]+)\]/g;
    const stripStrings = s => (s || "").replace(/"(?:[^"]|"")*"/g, '""').replace(/\/\/.*$/gm, "").replace(/--.*$/gm, "");

    function refs(expr, homeTable) {
      const out = { measures: new Set(), columns: new Set(), tables: new Set() };
      const e = stripStrings(expr); let m;
      while ((m = refRe.exec(e))) {
        const tbl = m[1] ? unq(m[1]) : "", name = m[2];
        if (tbl && allCols.has(colKey(tbl, name))) { out.columns.add(colKey(tbl, name)); out.tables.add(tbl); }
        else if (!tbl && mByName.has(name.toLowerCase())) out.measures.add(mByName.get(name.toLowerCase()).name);
        else if (!tbl && homeTable && allCols.has(colKey(homeTable, name))) out.columns.add(colKey(homeTable, name));
        else if (tbl && mByName.has(name.toLowerCase())) out.measures.add(mByName.get(name.toLowerCase()).name);
      }
      (e.match(/'(?:[^']|'')+'|\b[A-Za-z_]\w*\b/g) || []).forEach(w => { const n = unq(w); if (tableNames.has(n.toLowerCase())) out.tables.add(model.tables.find(t => t.name.toLowerCase() === n.toLowerCase()).name); });
      return out;
    }
    measures.forEach(m => { const r = refs(m.expression, m.table); m.deps = [...r.measures]; m.colRefs = [...r.columns]; m.tableRefs = [...r.tables]; });
    model.tables.forEach(t => t.columns.filter(c => c.calculated).forEach(c => { const r = refs(c.expression, t.name); c.colRefs = [...r.columns]; c.deps = [...r.measures]; }));

    // base columns a measure finally depends on (through other measures)
    const baseCache = {};
    function baseCols(name, seen = new Set()) {
      if (baseCache[name]) return baseCache[name];
      if (seen.has(name)) return new Set(); seen.add(name);
      const m = mByName.get(name.toLowerCase()); const s = new Set(m ? m.colRefs : []);
      (m ? m.deps : []).forEach(d => baseCols(d, seen).forEach(x => s.add(x)));
      return (baseCache[name] = s);
    }
    measures.forEach(m => { m.baseColumns = [...baseCols(m.name)]; });

    const used = new Set(); const usedCols = new Set(); const usage = {};
    report.pages.forEach(p => p.visuals.forEach(v => [...v.fields, ...v.filterFields].forEach(f => {
      const mm = mByName.get(f.name.toLowerCase());
      if ((f.kind === "measure" || f.kind === "unknown") && mm) { used.add(mm.name); (usage[mm.name] = usage[mm.name] || []).push({ page: p.name, visual: v.title || v.type }); }
      else usedCols.add(colKey(f.table, f.name));
    })));
    const stack = [...used];
    while (stack.length) { const n = stack.pop(); const m = mByName.get(n.toLowerCase()); (m ? m.deps : []).forEach(d => { if (!used.has(d)) { used.add(d); stack.push(d); } }); }
    measures.forEach(m => { m.onVisuals = usage[m.name] || []; m.used = used.has(m.name); m.colRefs.forEach(c => usedCols.add(c)); });
    model.tables.forEach(t => t.columns.forEach(c => { (c.colRefs || []).forEach(x => usedCols.add(x)); if (c.sortByColumn) usedCols.add(colKey(t.name, c.sortByColumn)); }));
    model.relationships.forEach(r => { usedCols.add(colKey(r.from.table, r.from.column)); usedCols.add(colKey(r.to.table, r.to.column)); });
    model.tables.forEach(t => t.columns.forEach(c => { c.used = usedCols.has(colKey(t.name, c.name)); }));
    model.measures = measures;
    model.hasReport = report.pages.length > 0;
    return { model, report };
  }

  async function readFileList(fileList) {
    const want = /\.(tmdl|bim|json)$/i;
    const files = [];
    for (const f of fileList) {
      const path = (f.webkitRelativePath || f.name).replace(/\\/g, "/");
      if (!want.test(path) || /\/\.pbi\/|\/StaticResources\/|\.platform$|cache\.abf/i.test(path) || f.size > 20e6) continue;
      files.push({ path: "/" + path, text: await f.text() });
    }
    return files;
  }

  return { parse, readFileList };
})();
