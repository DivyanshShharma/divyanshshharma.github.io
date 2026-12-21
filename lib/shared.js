// Shared helpers for all tools: Gemini API settings and calls, safe storage, small DOM utilities.
const Store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

const Gemini = {
  base: "https://generativelanguage.googleapis.com/v1beta",
  key() { return Store.get("gemini_key", ""); },
  model() { return Store.get("gemini_model", "gemini-2.5-flash"); },
  hasKey() { return !!this.key(); },

  async listModels(key) {
    const r = await fetch(`${this.base}/models?pageSize=200`, { headers: { "x-goog-api-key": key } });
    if (!r.ok) throw new Error(`Key check failed (${r.status}). Check that the key is correct.`);
    const j = await r.json();
    return (j.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map(m => m.name.replace("models/", ""))
      .filter(n => /gemini/.test(n) && !/embedding|image|tts|audio|vision|live/.test(n));
  },

  pickDefault(models) {
    const flash = models.filter(n => /flash/.test(n) && !/lite|preview|exp/.test(n));
    const pool = flash.length ? flash : models;
    return pool.sort().reverse()[0] || "gemini-2.5-flash";
  },

  async generate(prompt, { json = false, temperature = 0.2 } = {}) {
    const key = this.key();
    if (!key) throw new Error("No Gemini API key yet. Open Settings and paste your free key.");
    const body = { contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature } };
    if (json) body.generationConfig.responseMimeType = "application/json";
    const r = await fetch(`${this.base}/models/${encodeURIComponent(this.model())}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body)
    });
    if (!r.ok) {
      let msg = `AI request failed (${r.status}).`;
      try { const e = await r.json(); if (e.error && e.error.message) msg += " " + e.error.message; } catch (e) {}
      if (r.status === 429) msg = "Free-tier limit reached for now. Wait a minute and try again.";
      throw new Error(msg);
    }
    const j = await r.json();
    const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
    if (!text) throw new Error("The AI returned an empty answer. Try rephrasing.");
    if (!json) return text;
    try { return JSON.parse(text.replace(/^```(json)?|```$/g, "").trim()); }
    catch (e) { throw new Error("The AI answer was not valid JSON. Try again."); }
  }
};

// Compact AI bar shared by every tool. One key works across all tools on this site (same browser).
function mountSettings(el) {
  const state = () => Gemini.hasKey()
    ? `<span class="pill ok">AI on</span> <span class="small muted">${esc(Gemini.model())}</span>`
    : `<span class="pill med">AI off</span> <span class="small muted">Sample data shows demo results. Add a free key to use AI on your own files.</span>`;
  el.innerHTML = `
  <details class="settings aibar">
    <summary><span aria-hidden="true">🔑</span> <span id="sState">${state()}</span></summary>
    <div style="margin-top:10px">
      <p class="small muted">Uses Google Gemini with your own free key (aistudio.google.com → Get API key). Saved only in this browser and shared by all BI Copilot tools. Raw data rows are never sent to the AI.</p>
      <div class="row">
        <div class="grow"><label for="sKey">Gemini API key</label><input id="sKey" type="password" autocomplete="off" placeholder="Paste your key" value="${esc(Gemini.key())}"></div>
        <div class="grow"><label for="sModel">Model</label><select id="sModel"><option>${esc(Gemini.model())}</option></select></div>
      </div>
      <div class="row" style="margin-top:10px">
        <button class="btn small" id="sSave">Save and check key</button>
        <button class="btn small ghost" id="sClear">Remove key</button>
        <span id="sMsg" class="small muted"></span>
      </div>
    </div>
  </details>`;
  $("#sSave", el).onclick = async () => {
    const key = $("#sKey", el).value.trim(), msg = $("#sMsg", el);
    if (!key) { msg.textContent = "Paste a key first."; return; }
    msg.innerHTML = '<span class="spinner"></span> Checking…';
    try {
      const models = await Gemini.listModels(key);
      Store.set("gemini_key", key);
      const current = models.includes(Gemini.model()) ? Gemini.model() : Gemini.pickDefault(models);
      Store.set("gemini_model", current);
      $("#sModel", el).innerHTML = models.map(m => `<option ${m === current ? "selected" : ""}>${esc(m)}</option>`).join("");
      msg.textContent = `Key works. Using ${current}.`; $("#sState", el).innerHTML = state();
    } catch (e) { msg.textContent = e.message; }
  };
  $("#sModel", el).onchange = e => { Store.set("gemini_model", e.target.value); $("#sState", el).innerHTML = state(); };
  $("#sClear", el).onclick = () => { Store.del("gemini_key"); $("#sKey", el).value = ""; $("#sMsg", el).textContent = "Key removed from this browser."; $("#sState", el).innerHTML = state(); };
}
function openSettings() { const d = document.querySelector("details.aibar"); if (d) { d.open = true; d.scrollIntoView({ behavior: "smooth", block: "center" }); } }
// Demo label used when a tool shows a prepared result instead of a live AI call.
const DEMO_NOTE = '<span class="pill low">Demo result</span> ';

function setTabs(root) {
  const tabs = $$(".tab", root);
  tabs.forEach(t => t.onclick = () => {
    tabs.forEach(x => { x.setAttribute("aria-selected", x === t); $("#" + x.dataset.panel).classList.add("hidden"); });
    $("#" + t.dataset.panel).classList.remove("hidden");
  });
}

function renderTable(el, columns, rows, max = 300) {
  const isNum = columns.map((_, i) => rows.slice(0, 50).every(r => r[i] === null || typeof r[i] === "number"));
  const fmt = v => v === null || v === undefined ? '<span class="muted">null</span>'
    : typeof v === "number" ? (Number.isInteger(v) ? v.toLocaleString("en-IN") : (+v.toFixed(2)).toLocaleString("en-IN")) : esc(v);
  el.innerHTML = `<div class="tablewrap"><table class="data"><thead><tr>${columns.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead>
  <tbody>${rows.slice(0, max).map(r => `<tr>${r.map((v, i) => `<td class="${isNum[i] ? "num" : ""}">${fmt(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  ${rows.length > max ? `<p class="small muted">Showing ${max} of ${rows.length.toLocaleString("en-IN")} rows.</p>` : ""}`;
}

function downloadBlob(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Install/offline support: register the service worker at the site root.
(function () {
  try {
    const src = document.currentScript && document.currentScript.src;
    if (!src || !("serviceWorker" in navigator) || location.protocol === "file:") return;
    const root = new URL("../", src);
    navigator.serviceWorker.register(new URL("sw.js", root).href, { scope: root.href }).catch(() => {});
  } catch (e) {}
})();


// ---------- Site navigation (shared by the portfolio and every tool) ----------
const TOOLS = [
  ["dashboard-designer", "AI Dashboard Designer", "Requirement to a laid-out Power BI page", '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>'],
  ["ask-your-data", "Ask Your Data", "Questions in English or Hindi, answered with SQL", '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>'],
  ["dashboard-doc-qa", "Doc & QA Studio", "Audit, bilingual docs and KPI validation", '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15l2 2 4-4"/>'],
  ["performance-doctor", "Performance Doctor", "Find slow visuals, fix the DAX", '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'],
  ["dax-copilot", "DAX Copilot", "Explain, optimize and write measures", '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>'],
  ["report-narrator", "Report Narrator", "Data to an executive summary or WhatsApp update", '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>']
];
const SITE_ROOT = (() => { try { return new URL("../", document.currentScript.src).href; } catch (e) { return "/"; } })();
(function applyTheme() { try { const t = localStorage.getItem("theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) {} })();
function toolIcon(path, size = 22) { return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`; }
document.addEventListener("DOMContentLoaded", () => {
  if (document.querySelector(".sitenav")) return;
  const R = SITE_ROOT, here = location.pathname;
  const nav = document.createElement("nav"); nav.className = "sitenav"; nav.setAttribute("aria-label", "Main");
  nav.innerHTML = `<div class="in">
    <a class="brand" href="${R}index.html"><img src="${R}assets/icons/icon-192.png" alt="" width="28" height="28"><span>Divyansh Sharma</span></a>
    <button class="menuBtn" aria-expanded="false" aria-label="Open menu">☰</button>
    <div class="menu">
      <a href="${R}index.html#about">About</a>
      <a href="${R}index.html#experience">Experience</a>
      <div class="dd">
        <button class="ddBtn" aria-expanded="false" aria-haspopup="true">AI tools <span aria-hidden="true">▾</span></button>
        <div class="ddPanel" role="menu">
          ${TOOLS.map(([slug, name, desc, icon]) => `<a role="menuitem" href="${R}tools/${slug}/index.html"${here.includes("/" + slug + "/") ? ' aria-current="page"' : ""}><span class="ti">${toolIcon(icon)}</span><span><b>${name}</b><small>${desc}</small></span></a>`).join("")}
          <div class="ddFoot"><a href="${R}tools/index.html">All BI Copilot tools →</a><a href="${R}download/BI-Copilot.exe" download>Download for Windows</a></div>
        </div>
      </div>
      <a href="${R}index.html#get">Get the app</a>
      <a href="${R}index.html#contact" class="cta">Contact</a>
      <button class="themeBtn" aria-label="Switch light or dark theme"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button>
    </div></div>`;
  document.body.prepend(nav);
  const dd = nav.querySelector(".dd"), ddBtn = nav.querySelector(".ddBtn"), menuBtn = nav.querySelector(".menuBtn");
  ddBtn.onclick = e => { e.stopPropagation(); const o = dd.classList.toggle("open"); ddBtn.setAttribute("aria-expanded", o); };
  menuBtn.onclick = () => { const o = nav.classList.toggle("menuOpen"); menuBtn.setAttribute("aria-expanded", o); };
  document.addEventListener("click", e => { if (!dd.contains(e.target)) { dd.classList.remove("open"); ddBtn.setAttribute("aria-expanded", "false"); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { dd.classList.remove("open"); nav.classList.remove("menuOpen"); } });
  nav.querySelector(".themeBtn").onclick = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark"; try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  };
});
