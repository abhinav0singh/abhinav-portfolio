export type Project = {
  name: string;
  eyebrow: string;
  description: string;
  stack: string[];
  href: string;
  live?: string;
  category: "featured" | "backend" | "learning" | "pinned";
  accent: "lime" | "blue" | "orange" | "violet";
  proof?: string;
  image?: string;
};

export const featuredProjects: Project[] = [
  {
    name: "TaxSaathi",
    eyebrow: "Shipped product / serverless AWS",
    description:
      "A tax calculator that makes the FY 2026–27 rebate wall visible instead of hiding it behind a single number. Deterministic calculation stays separate from the AI-assisted parsing and explanation paths.",
    stack: ["AWS SAM", "Lambda", "DynamoDB", "Bedrock", "Amplify"],
    href: "https://github.com/abhinav0singh/taxsaathi",
    live: "https://main.d20j0nwiyvjjou.amplifyapp.com/",
    category: "featured",
    accent: "lime",
    proof: "79 automated checks · graceful AI fallback",
    image: "/projects/taxsaathi.png",
  },
  {
    name: "RailCache",
    eyebrow: "Shipped product / predictive navigation",
    description:
      "A railway crossing intelligence frontend built around a map-first workspace, route optimization, crossing alerts, and a time-machine view for future network state.",
    stack: ["Next.js 15", "Mapbox GL", "Deck.gl", "Zustand", "TanStack Query"],
    href: "https://github.com/abhinav0singh/rcip-frontend",
    live: "https://rcip-frontend.vercel.app/",
    category: "featured",
    accent: "blue",
    proof: "Real Mumbai crossing GeoJSON · mobile bottom sheet",
    image: "/projects/railcache.png",
  },
];

export const backendProject: Project = {
  name: "BankingTransactionSystem",
  eyebrow: "Backend deep-dive / financial correctness",
  description:
    "A payments backend organized around an immutable double-entry ledger. Balances are derived from history, transfer retries are made safe with idempotency keys, and multi-document changes run inside MongoDB sessions.",
  stack: ["Node.js", "Express", "MongoDB", "JWT", "Bcrypt"],
  href: "https://github.com/abhinav0singh/BankingTransactionSystem",
  category: "backend",
  accent: "orange",
  proof: "Ledger as source of truth · retry-safe transfers",
};

export const learningProjects: Project[] = [
  {
    name: "DBMS Practice Hub",
    eyebrow: "Learning build / pinned",
    description:
      "A focused DBMS and Oracle SQL practice project, kept compact in the showcase so the learning signal is present without competing with shipped systems.",
    stack: ["HTML", "Oracle SQL", "DBMS"],
    href: "https://github.com/abhinav0singh/DBMS_Prac",
    live: "https://abhinav0singh.github.io/DBMS_Prac/",
    category: "learning",
    accent: "violet",
    image: "/projects/dbms-prac.png",
  },
  {
    name: "Java Visual Memory Trainer",
    eyebrow: "Learning build / pinned",
    description:
      "A small visual memory-training project published as a browser experience. It stays in the portfolio as evidence of iteration and learning, not as a flagship product.",
    stack: ["JavaScript", "CSS"],
    href: "https://github.com/abhinav0singh/java-visual-memory-trainer",
    live: "https://abhinav0singh.github.io/java-visual-memory-trainer/",
    category: "learning",
    accent: "violet",
    image: "/projects/java-memory.png",
  },
];

export const lowWeightProjects: Project[] = [
  {
    name: "Monte-Carlo_VaR_CVaR",
    eyebrow: "Pinned / quantitative experiment",
    description: "A quantitative modelling project kept discoverable but visually quiet for a general SWE/backend positioning.",
    stack: ["Python"],
    href: "https://github.com/abhinav0singh/Monte-Carlo_VaR_CVaR",
    category: "pinned",
    accent: "blue",
  },
  {
    name: "Bangalore-house-Price-Prediction",
    eyebrow: "Pinned / ML experiment",
    description: "A house-price prediction project kept as a secondary pinned build rather than a core part of the backend story.",
    stack: ["Python", "Jupyter"],
    href: "https://github.com/abhinav0singh/Bangalore-house-Price-Prediction",
    category: "pinned",
    accent: "orange",
  },
];

export type ArchiveRepo = { name: string; label?: string; description: string; language: string; href: string; live?: string; demo?: string; type: "Product" | "Systems" | "Experiments" | "Learning"; tone: "lime" | "blue" | "orange" | "violet"; updated: string };

const repo = (name: string, description: string, language: string, type: ArchiveRepo["type"], tone: ArchiveRepo["tone"], updated: string, links: Pick<ArchiveRepo, "label" | "live" | "demo"> = {}): ArchiveRepo => ({ name, description, language, type, tone, updated, href: `https://github.com/abhinav0singh/${name}`, ...links });

export const repoArchive: ArchiveRepo[] = [
  repo("Sahara", "Heat-risk response for delivery fleets: flags hazardous conditions, guides riders, supports safe reassignment, and leaves a supervisor audit trail.", "TypeScript", "Product", "lime", "Oct 2026", { live: "https://main.d6hf0wv24qbik.amplifyapp.com", demo: "https://main.d6hf0wv24qbik.amplifyapp.com/#walkthrough" }),
  repo("Restaurant-Reconciliation-Agent", "Reconciles billing/KOT exports with Razorpay settlements and explains every rupee that failed to match.", "Python", "Product", "orange", "Sep 2026"),
  repo("HR_System", "Dayflow HRMS for employee/admin dashboards, attendance, leave, payroll, and AI insights on Next.js and Supabase.", "TypeScript", "Product", "blue", "Aug 2026"),
  repo("taxsaathi", "Makes the tax rebate wall visible; deterministic calculations stay separate from Bedrock parsing and explanations.", "JavaScript", "Product", "lime", "Sep 2026", { live: "https://main.d20j0nwiyvjjou.amplifyapp.com/" }),
  repo("rcip-frontend", "Production Mapbox/Deck.gl frontend for predicting railway crossing disruptions and rerouting in real time.", "TypeScript", "Product", "blue", "Sep 2026", { live: "https://rcip-frontend.vercel.app/" }),
  repo("solo-leveling-system-for-life", "A Windows system overlay that turns day/week/month planning into quests, streaks, and XP via Alt+M.", "JavaScript", "Product", "violet", "Dec 2026", { label: "LifeQuest" }),
  repo("TitanServer", "C++17 HTTP/1.1 server built from scratch; load testing led to keep-alive and lock improvements, 42,558 req/s, and 15ms p99.", "C++", "Systems", "lime", "Jul 2026"),
  repo("BankingTransactionSystem", "Node/Express/MongoDB payments backend where an immutable debit/credit ledger derives balances and idempotency makes retries safe.", "JavaScript", "Systems", "orange", "Aug 2026", { label: "Banking ledger" }),
  repo("scout-agent", "ADK-powered football scouting workspace combining Gemini planning, MongoDB player search, Streamlit analytics, and transfer recommendations.", "Python", "Systems", "blue", "Aug 2026"),
];
