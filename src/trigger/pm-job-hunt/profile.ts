// ─── YOUR PROFILE — edit this file to match your CV ─────────────────────────
//
// This is the only file you need to edit to personalise the automation.
// Add keywords from your resume, change the search queries, and the scoring
// engine will automatically prioritise jobs that match your background.
//
// HOW SCORING WORKS:
//   High weight   (15 pts each) — your core USP / niche skills
//   Medium weight  (8 pts each) — relevant experience you have
//   Low weight     (3 pts each) — general skills most candidates have
//   Max score: 100
//
//   Score ≥ 70  →  "Promising"   (Urgent priority in ClickUp + tag)
//   Score 50–69 →  "Good Match"  (High priority)
//   Score  < 50 →  "Standard"    (Normal priority)
//
// TIP: Be specific in HIGH_WEIGHT_KEYWORDS. The more niche, the better the signal.

// ─── High weight: your niche / standout skills ───────────────────────────────
export const HIGH_WEIGHT_KEYWORDS = [
  "agentic ai", "generative ai", "gen-ai", "gen ai", "llm", "large language model",
  "rag", "retrieval augmented", "ai agent", "ai automation",
  "workflow automation", "process automation", "intelligent automation",
  "enterprise saas", "saas platform", "platform strategy",
  "fintech", "financial technology", "compliance", "regtech",
  "0 to 1", "zero to one", "founding pm",
];

// ─── Medium weight: relevant experience you have ─────────────────────────────
export const MEDIUM_WEIGHT_KEYWORDS = [
  "machine learning", "ml", "artificial intelligence", "ai/ml", "ai product",
  "data science", "nlp", "computer vision",
  "b2b", "enterprise", "cross-functional", "stakeholder",
  "product strategy", "roadmap", "gtm", "go-to-market",
  "team leadership", "people manager", "managing pm", "managing product",
  "agile", "scrum", "product owner",
  "saas", "api product", "platform", "developer tools",
  "automation", "no-code", "low-code",
];

// ─── Low weight: general PM skills (most candidates have these) ──────────────
export const LOW_WEIGHT_KEYWORDS = [
  "product manager", "product management", "senior pm", "principal pm",
  "director of product", "group product manager",
  "sql", "python", "data analytics", "data-driven",
  "figma", "ux", "user research",
  "aws", "cloud", "infrastructure",
];

// ─── Search queries sent to Adzuna ───────────────────────────────────────────
// Each query fetches up to 50 jobs. Keep to 4–6 queries to stay within the
// free tier limit of 250 requests/day. Use job titles you are actually targeting.
export const SEARCH_QUERIES = [
  "senior product manager",
  "principal product manager",
  "director product management",
  "group product manager",
];
