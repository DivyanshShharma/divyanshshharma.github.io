// Synthetic sample datasets (fictional) for demos across industries. Each returns {name, table, header, rows}.
const Samples = (() => {
  function rng(seed) { let s = seed; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; }
  const months = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];

  function sales() {
    const r = rng(7), pick = a => a[Math.floor(r() * a.length)];
    const regions = { North: ["Delhi", "Jaipur", "Lucknow"], South: ["Bengaluru", "Chennai", "Hyderabad"], West: ["Mumbai", "Pune", "Ahmedabad"], East: ["Kolkata", "Patna"] };
    const cats = { Electronics: ["Phone", "Laptop", "Earbuds"], Home: ["Mixer", "Lamp", "Chair"], Fashion: ["Shirt", "Shoes", "Watch"] };
    const header = ["order_date", "region", "city", "category", "product", "channel", "units", "revenue", "profit"];
    const rows = [];
    for (let i = 0; i < 1500; i++) {
      const m = pick(months), reg = pick(Object.keys(regions)), cat = pick(Object.keys(cats));
      const units = 1 + Math.floor(r() * 8), price = cat === "Electronics" ? 4000 + r() * 30000 : 400 + r() * 3000;
      const rev = Math.round(units * price * (1 + months.indexOf(m) * 0.02));
      rows.push([`${m}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`, reg, pick(regions[reg]), cat, pick(cats[cat]), pick(["Online", "Store", "Partner"]), units, rev, Math.round(rev * (0.05 + r() * 0.25))]);
    }
    return { name: "Retail sales", table: "Sales", header, rows };
  }
  function loans() {
    const r = rng(11), pick = a => a[Math.floor(r() * a.length)];
    const states = { Maharashtra: ["Pune", "Nagpur"], Karnataka: ["Bengaluru", "Mysuru"], "Uttar Pradesh": ["Lucknow", "Noida"], Gujarat: ["Surat", "Vadodara"] };
    const header = ["disbursal_month", "state", "branch", "product", "loan_amount", "tenure_months", "status", "days_past_due"];
    const rows = [];
    for (let i = 0; i < 1200; i++) {
      const st = pick(Object.keys(states)), prod = pick(["Home Loan", "Loan Against Property", "Personal Loan", "Business Loan"]);
      const amt = Math.round((prod === "Home Loan" ? 1500000 + r() * 4e6 : 200000 + r() * 1.5e6) / 1000) * 1000;
      const dpd = r() < 0.82 ? 0 : Math.floor(r() * 120);
      rows.push([pick(months), st, pick(states[st]), prod, amt, pick([60, 120, 180, 240]), dpd === 0 ? "Current" : dpd > 90 ? "NPA" : "Overdue", dpd]);
    }
    return { name: "Loan portfolio", table: "Loans", header, rows };
  }
  function hr() {
    const r = rng(23), pick = a => a[Math.floor(r() * a.length)];
    const header = ["month", "department", "location", "headcount", "hires", "exits", "avg_tenure_years", "engagement_score"];
    const rows = [];
    ["Engineering", "Sales", "Operations", "Finance", "HR", "Support"].forEach(d => ["Gurugram", "Bengaluru", "Pune"].forEach(l => {
      let hc = 40 + Math.floor(r() * 200);
      months.forEach(m => { const h = Math.floor(r() * 12), e = Math.floor(r() * 9); hc += h - e; rows.push([m, d, l, hc, h, e, Math.round((1 + r() * 5) * 10) / 10, Math.round((55 + r() * 40) * 10) / 10]); });
    }));
    return { name: "HR workforce", table: "Workforce", header, rows };
  }
  function education() {
    const r = rng(42), pick = a => a[Math.floor(r() * a.length)];
    const states = { Jharkhand: ["Ranchi", "Dhanbad", "Bokaro"], Maharashtra: ["Pune", "Nagpur", "Nashik"], "Madhya Pradesh": ["Bhopal", "Indore"], "Himachal Pradesh": ["Shimla", "Mandi"] };
    const header = ["month", "state", "district", "school_code", "grade", "registered_students", "active_students", "usage_minutes", "attendance_pct"];
    const rows = [], schools = [];
    Object.entries(states).forEach(([st, ds]) => ds.forEach(d => { for (let i = 0; i < 5; i++) schools.push([String(20200000000 + Math.floor(r() * 9e8)), st, d]); }));
    schools.forEach(([c, st, d]) => months.slice(6, 12).forEach(m => [6, 7, 8].forEach(g => {
      const reg = 20 + Math.floor(r() * 60), act = Math.floor(reg * (0.2 + r() * 0.7));
      rows.push([m, st, d, c, g, reg, act, Math.round(act * (5 + r() * 40)), Math.round((55 + r() * 40) * 10) / 10]);
    })));
    return { name: "School programme", table: "Schools", header, rows };
  }
  return { list: [["sales", "Retail sales"], ["loans", "Loan portfolio (BFSI)"], ["hr", "HR workforce"], ["education", "School programme"]], get: id => ({ sales, loans, hr, education })[id]() };
})();
