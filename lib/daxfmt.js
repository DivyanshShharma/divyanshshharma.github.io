// Small DAX formatter: uppercases functions, breaks long calls over lines, keeps short calls inline.
function formatDax(src) {
  const toks = []; let i = 0; const s = src.replace(/\r/g, "");
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '"') { let j = i + 1; while (j < s.length && !(s[j] === '"' && s[j + 1] !== '"')) { if (s[j] === '"') j++; j++; } toks.push({ t: "str", v: s.slice(i, j + 1) }); i = j + 1; continue; }
    if (c === "'") { let j = i + 1; while (j < s.length && !(s[j] === "'" && s[j + 1] !== "'")) { if (s[j] === "'") j++; j++; } toks.push({ t: "tbl", v: s.slice(i, j + 1) }); i = j + 1; continue; }
    if (c === "[") { const j = s.indexOf("]", i); toks.push({ t: "col", v: s.slice(i, j < 0 ? s.length : j + 1) }); i = j < 0 ? s.length : j + 1; continue; }
    if (s.startsWith("//", i) || s.startsWith("--", i)) { const j = s.indexOf("\n", i); toks.push({ t: "cmt", v: s.slice(i, j < 0 ? s.length : j) }); i = j < 0 ? s.length : j; continue; }
    if (s.startsWith("/*", i)) { const j = s.indexOf("*/", i); toks.push({ t: "cmt", v: s.slice(i, j < 0 ? s.length : j + 2) }); i = j < 0 ? s.length : j + 2; continue; }
    if ("(),".includes(c)) { toks.push({ t: c, v: c }); i++; continue; }
    const m = s.slice(i).match(/^(<=|>=|<>|&&|\|\||==|[-+*\/&=<>^])/);
    if (m) { toks.push({ t: "op", v: m[0] }); i += m[0].length; continue; }
    const w = s.slice(i).match(/^[A-Za-z_][\w.]*|^\d+(\.\d+)?/);
    if (w) { toks.push({ t: "word", v: w[0] }); i += w[0].length; continue; }
    toks.push({ t: "op", v: c }); i++;
  }
  toks.forEach((t, k) => { if (t.t === "word" && toks[k + 1] && toks[k + 1].t === "(") t.v = t.v.toUpperCase(); if (t.t === "word" && /^(var|return|true|false|in|not|and|or)$/i.test(t.v)) t.v = t.v.toUpperCase(); });
  const flat = (a, b) => { let o = ""; for (let k = a; k < b; k++) { const t = toks[k], p = toks[k - 1]; if (k > a && !(t.t === "(" || t.t === ")" || t.t === "," || p.t === "(" || (p.t === "word" && t.t === "col" && false) || (p.t === "tbl" && t.t === "col") || (p.t === "word" && t.t === "col" && /^[A-Za-z_]/.test(p.v) && !/^(VAR|RETURN|IN|NOT|AND|OR)$/.test(p.v)))) o += " "; if (t.t === ",") o += ","; else o += t.v; } return o.replace(/ ,/g, ","); };
  const match = k => { let d = 0; for (let j = k; j < toks.length; j++) { if (toks[j].t === "(") d++; else if (toks[j].t === ")" && --d === 0) return j; } return toks.length - 1; };
  function fmt(a, b, ind) {
    let out = "", line = "";
    const pad = "    ".repeat(ind);
    for (let k = a; k < b; k++) {
      const t = toks[k];
      if (t.t === "word" && (t.v === "VAR" || t.v === "RETURN") && line.trim()) { out += pad + line.trim() + "\n"; line = ""; }
      if (t.t === "cmt") { if (line.trim()) { out += pad + line.trim() + "\n"; line = ""; } out += pad + t.v + "\n"; continue; }
      if (t.t === "(") {
        const e = match(k), inner = flat(k + 1, e);
        if (inner.length <= 60 && !toks.slice(k + 1, e).some(x => x.t === "cmt")) { line += "(" + inner + ")"; k = e; continue; }
        out += pad + line.trim() + "(\n"; line = "";
        let st = k + 1, d = 0;
        for (let j = k + 1; j <= e; j++) {
          if (toks[j].t === "(") d++; else if (toks[j].t === ")") d--;
          if ((toks[j].t === "," && d === 0) || j === e) { out += fmt(st, j, ind + 1).replace(/\n$/, "") + (j === e ? "\n" : ",\n"); st = j + 1; }
        }
        line = ")"; k = e; continue;
      }
      const p = toks[k - 1];
      const glue = !line || line.endsWith("(") || t.t === "," || (p && p.t === "tbl" && t.t === "col") || (p && p.t === "word" && t.t === "col" && !/^(VAR|RETURN|IN|NOT|AND|OR)$/.test(p.v));
      line += (glue ? "" : " ") + t.v;
    }
    if (line.trim()) out += pad + line.trim() + "\n";
    return out;
  }
  return fmt(0, toks.length, 0).replace(/\n{3,}/g, "\n\n").trim();
}
