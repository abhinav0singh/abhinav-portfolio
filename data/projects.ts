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
