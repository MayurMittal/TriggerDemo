import { schedules, tasks } from "@trigger.dev/sdk";
import { postToClickup } from "./post-to-clickup.js";
import {
  HIGH_WEIGHT_KEYWORDS,
  MEDIUM_WEIGHT_KEYWORDS,
  LOW_WEIGHT_KEYWORDS,
  SEARCH_QUERIES,
} from "./profile.js";

// ─── Score a job against Mayur's profile ─────────────────────────────────────
function scoreJob(title: string, description: string): number {
  const text = `${title} ${description}`.toLowerCase();
  let score = 0;

  for (const kw of HIGH_WEIGHT_KEYWORDS) {
    if (text.includes(kw)) score += 15;
  }
  for (const kw of MEDIUM_WEIGHT_KEYWORDS) {
    if (text.includes(kw)) score += 8;
  }
  for (const kw of LOW_WEIGHT_KEYWORDS) {
    if (text.includes(kw)) score += 3;
  }

  return Math.min(score, 100);
}

// ─── Adzuna job shape ─────────────────────────────────────────────────────────
interface AdzunaJob {
  id: string;
  title: string;
  company: { display_name: string };
  location: { display_name: string };
  description: string;
  redirect_url: string;
  created: string;
  salary_min?: number;
  salary_max?: number;
  contract_type?: string;
}

interface AdzunaResponse {
  results: AdzunaJob[];
  count: number;
}

export interface Job {
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  postedAt: string;
  salary: string;
  score: number;
}

// ─── Fetch one page of Adzuna results ────────────────────────────────────────
async function fetchAdzunaJobs(
  appId: string,
  apiKey: string,
  query: string
): Promise<Job[]> {
  const params = new URLSearchParams({
    app_id: appId,
    app_key: apiKey,
    what: query,
    results_per_page: "50",
    max_days_old: "1",
    sort_by: "date",
  });

  const url = `https://api.adzuna.com/v1/api/jobs/in/search/1?${params}`;
  console.log(`Fetching Adzuna: query="${query}"`);

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    console.log(`Adzuna fetch failed for "${query}": ${response.status}`);
    return [];
  }

  const data = (await response.json()) as AdzunaResponse;
  console.log(`Adzuna returned ${data.results?.length ?? 0} jobs for "${query}"`);

  // Title-level filter — only keep genuine PM roles
  const PM_TITLE_KEYWORDS = [
    "product manager", "product management", "product lead",
    "product owner", "principal pm", "group pm",
    "director of product", "director, product", "director product",
    "vp of product", "vp product", "head of product",
    "chief product", "senior pm",
  ];

  const pmResults = (data.results ?? []).filter((item) => {
    const t = item.title.toLowerCase();
    return PM_TITLE_KEYWORDS.some((kw) => t.includes(kw));
  });

  console.log(`After PM title filter: ${pmResults.length} jobs for "${query}"`);

  return pmResults.map((item) => {
    const salary =
      item.salary_min && item.salary_max
        ? `₹${Math.round(item.salary_min / 100000)}L – ₹${Math.round(item.salary_max / 100000)}L`
        : item.salary_min
        ? `₹${Math.round(item.salary_min / 100000)}L+`
        : "Not specified";

    const score = scoreJob(item.title, item.description);

    return {
      title: item.title,
      company: item.company.display_name,
      location: item.location.display_name,
      url: item.redirect_url,
      description: item.description,
      postedAt: item.created,
      salary,
      score,
    };
  });
}

// ─── Scheduled task: runs at 5:00 AM IST = 23:30 UTC ────────────────────────
export const fetchPMJobs = schedules.task({
  id: "fetch-pm-jobs",
  cron: "30 23 * * *", // 11:30 PM UTC = 5:00 AM IST

  run: async () => {
    const appId = process.env.ADZUNA_APP_ID;
    if (!appId) throw new Error("ADZUNA_APP_ID is not set");

    const apiKey = process.env.ADZUNA_API_KEY;
    if (!apiKey) throw new Error("ADZUNA_API_KEY is not set");

    console.log("Starting PM job hunt — fetching from Adzuna...");

    const queries = SEARCH_QUERIES;

    // Fetch all queries in sequence to avoid rate limiting
    const allJobs: Job[] = [];
    for (const query of queries) {
      const jobs = await fetchAdzunaJobs(appId, apiKey, query);
      allJobs.push(...jobs);
    }

    console.log(`Fetched ${allJobs.length} raw jobs across all queries`);

    // Deduplicate by URL within this batch
    const seen = new Set<string>();
    const uniqueJobs = allJobs.filter((job) => {
      if (!job.url || seen.has(job.url)) return false;
      seen.add(job.url);
      return true;
    });

    console.log(`${uniqueJobs.length} unique jobs after dedup`);

    const promising = uniqueJobs.filter((j) => j.score >= 70).length;
    const good = uniqueJobs.filter((j) => j.score >= 50 && j.score < 70).length;
    console.log(`Scores: ${promising} promising (≥70), ${good} good (50-69), ${uniqueJobs.length - promising - good} normal`);

    if (uniqueJobs.length === 0) {
      console.log("No jobs found today.");
      return { fetched: 0, unique: 0, promising: 0 };
    }

    // Fan out — one post-to-clickup task per job
    await tasks.batchTrigger<typeof postToClickup>(
      "post-to-clickup",
      uniqueJobs.map((job) => ({
        payload: job,
        options: {
          // Idempotency key = job URL, so the same job is never double-posted
          idempotencyKey: Buffer.from(job.url).toString("base64").slice(0, 64),
        },
      }))
    );

    return { fetched: allJobs.length, unique: uniqueJobs.length, promising };
  },
});
