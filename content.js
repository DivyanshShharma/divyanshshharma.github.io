// ============================================================
//  SITE CONTENT – edit this file to update the website.
//  Add a new job at the TOP of JOBS, a new certificate to CERTS,
//  a new project to PROJECTS. No other file needs to change.
// ============================================================
const SITE = {
  name: "Divyansh Sharma",
  kicker: "Data Analyst · SQL · Analytics · AI",
  headline: "I turn messy data into",
  headline2: "clear, confident decisions.",
  lead: "I'm Divyansh, a Data Analyst with 4+ years across EdTech, lending and insurance. I work end to end: pulling and cleaning data with SQL and Snowflake, modelling it, building the reports leaders and field teams use, and automating the slow parts with Python and AI. I'm growing toward data engineering.",
  location: "New Delhi, India",
  email: "divyansh20sharma@gmail.com",
  linkedin: "https://www.linkedin.com/in/divyansh-sharma-371080213",
  githubUser: "divyanshshharma",

  about: [
    "My work starts where the data is messy: CRM exports, warehouse tables, flat files from the field. I write the SQL to extract and clean it, check it against the source, model it, and turn it into dashboards and reports that people use every day, from a CEO's morning numbers to a district officer's school list.",
    "Along the way I've worked with Snowflake, SQL Server, Azure Synapse, Databricks and Microsoft Fabric, and with users who range from senior leadership and government officials to sales advisors. I care about two things most: numbers that are right, and reports that are easy to act on.",
    "I use AI to remove the repetitive parts of analytics work, and I built BI Copilot, six tools I use in my own job for SQL, documentation, validation, design and performance."
  ],

  stats: [
    { value: "4+", label: "years as a Data Analyst" },
    { value: "3", label: "domains: EdTech, lending, insurance" },
    { value: "4", label: "companies, India and UAE" },
    { value: "6", label: "AI tools built" }
  ],

  JOBS: [
    {
      role: "Associate Data and Insights Engineer", note: "Data Analyst, Mar – Sep 2026",
      company: "ConveGenius.AI", where: "Noida, India", when: "Mar 2026 – Present", domain: "EdTech · Government programmes",
      summary: "Reporting and data for state government education programmes across 7 Indian states.",
      points: [
        "Deliver and maintain 15–20 Power BI dashboards used by state officials, district officers, fellows and school heads.",
        "Handle requests end to end through Jira: requirements, KPIs, wireframes, build, test and delivery.",
        "Extract and clean school- and student-level data from Snowflake, Azure Synapse, SQL Server and flat files using SQL and Python (pandas).",
        "Consolidated 274 DAX measures across three products into one KPI reference, removed 45 redundant measures and fixed 8 defects before release.",
        "Built a data download option for external users of public reports, recognised by the CTO, and an in-report panel that explains every KPI."
      ],
      stack: ["SQL", "Snowflake", "Azure Synapse", "Python", "Power BI", "Jira"]
    },
    {
      role: "Data Analyst", company: "IIFL Home Finance", where: "Gurugram, India", when: "May 2024 – Feb 2026", domain: "Lending · Housing finance",
      summary: "Business Control Unit reporting for senior management and state credit teams.",
      points: [
        "Built incentive, loan-performance and green-building certification dashboards for senior management and state credit managers.",
        "Extracted, cleaned and validated data from SQL Server, Azure SQL and flat files; validation checks improved data accuracy by 15%.",
        "Automated recurring reports, cutting manual effort by 30%."
      ],
      stack: ["SQL Server", "Azure SQL", "Power BI", "Looker Studio", "Excel"]
    },
    {
      role: "Data Analyst", company: "InsuranceMarket.ae (AFIA Insurance Brokerage)", where: "Dubai, UAE (remote)", when: "Jan 2022 – May 2024", domain: "Insurance · Sales analytics",
      summary: "Marketing and analytics team, reporting to the CMO.",
      points: [
        "Built daily conversion tables and dashboards for the CEO, sales and marketing heads from Zoho CRM, SQL and Snowflake data.",
        "Introduced weekly lead caps from advisor conversion analysis, cutting leads per advisor from 100+ to 20–30 and improving conversion.",
        "Built incentive dashboards and weekly payout reports; tracked daily NPS and escalated detractors, improving NPS by 8%."
      ],
      stack: ["SQL", "Snowflake", "Zoho CRM", "Power BI", "Looker Studio"]
    },
    {
      role: "Senior MIS Analyst", note: "Assistant Manager grade", company: "SMC Insurance Brokers", where: "Noida, India", when: "Feb 2018 – Aug 2021", domain: "Insurance · MIS",
      summary: "Daily MIS for regional sales managers, branch heads and top management.",
      points: [
        "Reconciled daily data from partners including HDFC Life, Bharti AXA Life and Exide Life.",
        "Automated report processing with SQL, Excel and macros, saving 2 hours of manual work per report."
      ],
      stack: ["SQL", "Excel", "Macros", "Google Sheets"]
    }
  ],

  SKILLS: [
    { group: "Data and SQL", items: ["SQL", "Snowflake", "SQL Server", "MySQL", "PostgreSQL", "Data cleaning", "Data validation", "ETL"] },
    { group: "Cloud and engineering", items: ["Azure Synapse", "Azure Databricks", "Microsoft Fabric", "Azure SQL", "ADLS", "Python (pandas)"] },
    { group: "BI and reporting", items: ["Power BI", "DAX", "Power Query", "Data modeling", "Looker Studio", "Advanced Excel", "KPI design"] },
    { group: "AI and automation", items: ["Gemini API", "Claude", "Prompt design", "Text-to-SQL", "Report automation"] }
  ],

  CERTS: [
    { name: "Power BI Data Analyst Associate (PL-300)", by: "Microsoft", badge: "MS" },
    { name: "The Complete SQL Masterclass", by: "Udemy", badge: "SQL" },
    { name: "Oracle Database for Developers", by: "Oracle", badge: "DB" },
    { name: "Preparing Data for Analysis with Microsoft Excel", by: "Coursera", badge: "XL" }
  ],

  EDUCATION: [
    { degree: "MBA, Information Technology and Finance", school: "Swami Vivekanand Subharti University, Meerut", when: "2024 – 2026" },
    { degree: "Bachelor of Arts, Economics", school: "University of Delhi", when: "2012 – 2015" }
  ]
};
