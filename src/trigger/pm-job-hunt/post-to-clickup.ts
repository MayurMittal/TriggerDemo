import { task } from "@trigger.dev/sdk";

const CLICKUP_API = "https://api.clickup.com/api/v2";

interface Job {
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  postedAt: string;
  salary: string;
  score: number;
}

// ─── ClickUp priority: 1=urgent, 2=high, 3=normal, 4=low ────────────────────
function getPriority(score: number): number {
  if (score >= 70) return 1; // urgent  → "Promising"
  if (score >= 50) return 2; // high
  return 3;                  // normal
}

function getScoreLabel(score: number): string {
  if (score >= 70) return "Promising";
  if (score >= 50) return "Good Match";
  return "Standard";
}

// ─── Check if a task with this job URL already exists in the list ────────────
async function jobAlreadyExists(apiKey: string, listId: string, jobUrl: string): Promise<boolean> {
  // Search ClickUp tasks for the URL in the description
  // We search by custom field isn't available on free plan, so we search by text
  const searchUrl = `${CLICKUP_API}/list/${listId}/task?include_closed=true&page=0`;

  const res = await fetch(searchUrl, {
    headers: { Authorization: apiKey },
  });

  if (!res.ok) {
    console.log(`ClickUp list fetch failed: ${res.status}`);
    return false; // if we can't check, allow the post (better than silent skip)
  }

  const data = await res.json() as { tasks: Array<{ description?: string }> };

  return data.tasks.some((task) =>
    task.description?.includes(jobUrl)
  );
}

// ─── Create a ClickUp task for the job ───────────────────────────────────────
async function createClickUpTask(apiKey: string, listId: string, job: Job): Promise<void> {
  const priority = getPriority(job.score);
  const label = getScoreLabel(job.score);

  const taskName = `${job.company} — ${job.title}`;

  const description = [
    `Match Score: ${job.score}/100 (${label})`,
    ``,
    `Location: ${job.location}`,
    `Salary: ${job.salary}`,
    `Posted: ${job.postedAt}`,
    ``,
    `Apply: ${job.url}`,
    ``,
    `───────────────────────────────`,
    job.description.slice(0, 1000),
  ].join("\n");

  const body = {
    name: taskName,
    description,
    priority,
    tags: job.score >= 70 ? ["promising", "pm-jobs"] : ["pm-jobs"],
  };

  const res = await fetch(`${CLICKUP_API}/list/${listId}/task`, {
    method: "POST",
    headers: {
      Authorization: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`ClickUp task creation failed (${res.status}): ${err}`);
  }

  console.log(`Created task: [${label}] ${taskName} (score: ${job.score})`);
}

// ─── Task: post one job to ClickUp ───────────────────────────────────────────
export const postToClickup = task({
  id: "post-to-clickup",
  retry: { maxAttempts: 3, minTimeoutInMs: 2000, factor: 2 },

  run: async (job: Job) => {
    const apiKey = process.env.CLICKUP_API_KEY;
    if (!apiKey) throw new Error("CLICKUP_API_KEY is not set");

    const listId = process.env.CLICKUP_LIST_ID;
    if (!listId) throw new Error("CLICKUP_LIST_ID is not set");

    if (!job.url) {
      console.log("Skipping job with no URL");
      return { skipped: true, reason: "no URL" };
    }

    // Skip if already posted
    const exists = await jobAlreadyExists(apiKey, listId, job.url);
    if (exists) {
      console.log(`Skipping duplicate: ${job.title} at ${job.company}`);
      return { skipped: true, reason: "duplicate" };
    }

    await createClickUpTask(apiKey, listId, job);
    return { posted: true, score: job.score };
  },
});
