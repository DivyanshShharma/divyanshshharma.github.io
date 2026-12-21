// Best-practice and performance rules for a parsed PBIP model. Shared by Doc & QA Studio and Performance Doctor.
const PbipAudit = (() => {
  const strip = s => (s || "").replace(/"(?:[^"]|"")*"/g, '""').replace(/\/\/.*$/gm, "").replace(/--.*$/gm, "");

  // DAX patterns that are slow or fragile. Each returns a short reason if it matches.
  const DAX_RULES = [
    { id: "divide", sev: "med", perf: false, test: e => /(\]|\))\s*\/\s*(\[|[A-Za-z_'(])/.test(e), msg: "Uses the / operator. DIVIDE() handles division by zero safely." },
    { id: "filter-table", sev: "high", perf: true, test: (e, m, tables) => { const r = /FILTER\s*\(\s*('(?:[^']|'')+'|[A-Za-z_]\w*)\s*,/gi; let x; while ((x = r.exec(e))) { const n = x[1].replace(/^'|'$/g, ""); if (tables.has(n.toLowerCase())) return true; } return false; }, msg: "FILTER over a whole table forces row-by-row work. Filter a column instead (e.g. Table[Col] > 0) or use KEEPFILTERS." },
    { id: "iferror", sev: "med", perf: true, test: e => /\b(IFERROR|ISERROR)\s*\(/i.test(e), msg: "IFERROR/ISERROR are slow and hide errors. Handle the case directly (DIVIDE, IF with ISBLANK)." },
    { id: "iterator-filter", sev: "high", perf: true, test: e => /\b(SUMX|AVERAGEX|COUNTX|MAXX|MINX)\s*\(\s*FILTER\s*\(/i.test(e), msg: "Iterator over FILTER(). Use CALCULATE with column filters instead." },
    { id: "countrows-filter", sev: "med", perf: true, test: e => /COUNTROWS\s*\(\s*FILTER\s*\(/i.test(e), msg: "COUNTROWS(FILTER(...)) can often be CALCULATE(COUNTROWS(...), column filter)." },
    { id: "nested-iterators", sev: "med", perf: true, test: e => (e.match(/\b(SUMX|AVERAGEX|COUNTX|MAXX|MINX|RANKX|FILTER|ADDCOLUMNS)\s*\(/gi) || []).length >= 3, msg: "Several iterators are nested. Store repeated parts in VAR and reduce row-by-row work." },
    { id: "all-table", sev: "low", perf: true, test: e => /\bALL\s*\(\s*('(?:[^']|'')+'|[A-Za-z_]\w*)\s*\)/i.test(e) && !/\[/.test((e.match(/\bALL\s*\(([^)]*)\)/i) || ["", ""])[1]), msg: "ALL(entire table) removes every filter on that table. Use ALL(Table[Column]) or REMOVEFILTERS on only what you need." },
    { id: "no-var", sev: "low", perf: true, test: e => { const refs = e.match(/\[[^\]]+\]/g) || []; const c = {}; refs.forEach(r => c[r] = (c[r] || 0) + 1); return !/\bVAR\b/i.test(e) && Object.values(c).some(n => n >= 3); }, msg: "The same measure or column is referenced 3+ times. Store it in a VAR so it is calculated once." }
  ];

  function daxIssues(m, tables) {
    const e = strip(m.expression);
    return DAX_RULES.filter(r => r.test(e, m, tables)).map(r => ({ rule: r.id, sev: r.sev, perf: r.perf, msg: r.msg }));
  }

  function run(model, report) {
    const out = [];
    const add = (sev, area, object, issue, fix, perf = false) => out.push({ sev, area, object, issue, fix, perf });
    const tables = new Set(model.tables.map(t => t.name.toLowerCase()));

    if (model.autoDateTime) add("high", "Model", "Auto date/time", "Auto date/time is on. Power BI creates a hidden date table for every date column, which makes the model bigger and slower.", "File > Options > Current file > Data load > untick Auto date/time, and use one proper Date table.", true);
    model.relationships.forEach(r => {
      const name = `${r.from.table}[${r.from.column}] → ${r.to.table}[${r.to.column}]`;
      if (r.bothDirections) add("med", "Relationship", name, "Filters flow in both directions. This can give wrong totals and slows queries.", "Set cross filter direction to Single unless a measure really needs both; use CROSSFILTER() inside that measure.", true);
      if (r.manyToMany) add("med", "Relationship", name, "Many-to-many relationship.", "Check whether a bridge or dimension table can make it one-to-many.", true);
      if (!r.active) add("low", "Relationship", name, "Inactive relationship.", "Fine if used with USERELATIONSHIP; otherwise remove it.");
      const fk = model.tables.find(t => t.name === r.from.table)?.columns.find(c => c.name === r.from.column);
      if (fk && !fk.hidden) add("low", "Column", `${r.from.table}[${r.from.column}]`, "Key column on the many side is visible to report users.", "Hide it so users pick the field from the dimension table.");
    });
    model.tables.forEach(t => {
      if (/^(LocalDateTable_|DateTableTemplate_)/.test(t.name)) return;
      t.columns.filter(c => c.calculated).forEach(c => add("low", "Column", `${t.name}[${c.name}]`, "Calculated column (computed at refresh and stored in memory).", "Move it to Power Query or the source SQL if possible, or use a measure if it is only aggregated.", true));
      t.columns.filter(c => !c.used && !c.hidden && model.hasReport).forEach(c => add("low", "Unused", `${t.name}[${c.name}]`, "Column is not used in visuals, measures, relationships or sorting.", "Remove it from the model (or the source query) to save memory, after checking other reports that use this model.", true));
      const inRel = model.relationships.some(r => r.from.table === t.name || r.to.table === t.name);
      if (!inRel && t.columns.length && model.tables.length > 1 && !t.hidden) add("low", "Table", t.name, "Table has no relationships.", "Fine for parameter/measure tables; otherwise connect it or remove it.");
    });
    model.measures.forEach(m => {
      if (model.hasReport && !m.used) add("med", "Unused", m.name, "Measure is not used on any visual or by any other used measure.", "Delete it, or move it to a 'Not in use' display folder, after checking other reports on this model.");
      if (!m.description) add("low", "Documentation", m.name, "Measure has no description.", "Add a description so report users see what it means on hover.");
      if (!m.formatString) add("low", "Formatting", m.name, "No format string set.", "Set a format (e.g. #,0 or 0.0%) so every visual shows it the same way.");
      daxIssues(m, tables).forEach(d => add(d.sev, "DAX", m.name, d.msg, "See the measure's suggested fix.", d.perf));
    });
    report.pages.forEach(p => { if (p.visuals.length > 15) add("med", "Report", p.name, `${p.visuals.length} visuals on one page. Each visual sends its own query.`, "Split the page, use bookmarks/drill-through, or combine cards into a multi-row card.", true); });
    const order = { high: 0, med: 1, low: 2 };
    return out.sort((a, b) => order[a.sev] - order[b.sev]);
  }

  return { run, daxIssues, DAX_RULES };
})();
