# Divyansh Sharma – Portfolio and BI Copilot

Live site: https://divyanshshharma.github.io

BI Copilot is a set of six browser-based AI tools for Power BI and data work:

| Tool | What it does |
|---|---|
| Ask Your Data | Ask questions about a CSV/Excel file in English or Hindi; AI writes SQL that runs in the browser (SQLite); data quality checks |
| AI Dashboard Designer | Recommends visuals, lays them out on a Power BI canvas, previews them, exports a Power BI page (PBIR), theme and wireframe |
| Dashboard Doc & QA Studio | Reads a Power BI project (TMDL/PBIR): audit, unused objects, bilingual documentation, Excel validation pack, "Ask about this dashboard" |
| Performance Doctor | Reads Performance Analyzer exports, ranks slow visuals, diagnoses measures, suggests faster DAX with a proof query, compares before/after |
| DAX Copilot | Formats, checks, explains and optimizes DAX; writes new measures from a description |
| Report Narrator | Period-over-period comparison with risers/fallers, written as a summary, email or WhatsApp update |

Privacy: files are read in the browser. Only column names, DAX formulas or calculated summaries are sent to the AI (Google Gemini, using the visitor's own API key, stored only in their browser).

Built with plain HTML/JavaScript, sql.js, SheetJS, Chart.js and JSZip.
