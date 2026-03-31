# PM Job Hunt — Daily Job Aggregator via Trigger.dev

> Automatically curate and prioritize senior PM job listings in your ClickUp inbox every morning.

---

## The Problem

Job boards are noisy. Manually searching LinkedIn or Naukri every day wastes time, buries senior roles under junior listings, and gives you no way to know which jobs actually match your background before you even open them.

This automation fixes that:

- Fetches PM job listings every morning at 5:00 AM IST
- Filters out non-PM roles at the title level
- Scores every job against your CV using a weighted keyword engine
- Posts results to ClickUp with priority set by match score — so your most relevant jobs float to the top automatically

---

## How It Works

```
Adzuna Jobs API
  → Fetch up to 50 jobs × N search queries
  → Filter by PM title keywords (drops Software Engineers, Managers, etc.)
  → Score each job against your profile keywords (0–100)
  → Deduplicate by job URL
  → Post to ClickUp as tasks, priority set by score
```

| Score | Priority in ClickUp | Tag |
|---|---|---|
| ≥ 70 | Urgent | `promising`, `pm-jobs` |
| 50–69 | High | `pm-jobs` |
| < 50 | Normal | `pm-jobs` |

Duplicate jobs (same URL) are never posted twice — safe to run daily without cluttering your list.

---

## Prerequisites

All services below have free tiers — no credit card needed.

| Service | Purpose | Free Tier |
|---|---|---|
| [Trigger.dev](https://trigger.dev) | Runs the automation on a schedule | Free hobby plan |
| [Adzuna Developer](https://developer.adzuna.com) | Jobs API (India coverage) | Free, 250 req/day |
| [ClickUp](https://clickup.com) | Output — where your job list lives | Free forever |

---

## Setup

### Step 1 — Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/pm-job-hunt.git
cd pm-job-hunt
npm install
```

### Step 2 — Get your API keys

**Trigger.dev**
1. Sign up at [trigger.dev](https://trigger.dev) and create a new project
2. Go to your project → **Settings** → **API Keys** → copy the Secret Key
3. Copy the **Project ID** from the project settings page (format: `proj_xxxxxxxx`)

**Adzuna**
1. Register at [developer.adzuna.com](https://developer.adzuna.com)
2. Go to **My Apps** → **Access Details**
3. Copy your **App ID** and **API Key**

**ClickUp**
1. Go to **Settings** → **Apps** → **API Token** → copy your token
2. Open the ClickUp List where you want jobs to appear
3. Copy the **List ID** from the URL: `app.clickup.com/xxxxx/v/l/XXXXXXXXX` — the last number is your List ID

### Step 3 — Configure your environment

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
TRIGGER_SECRET_KEY=tr_dev_YOUR_KEY_HERE
TRIGGER_PROJECT_ID=proj_YOUR_PROJECT_ID_HERE
ADZUNA_APP_ID=YOUR_APP_ID
ADZUNA_API_KEY=YOUR_API_KEY
CLICKUP_API_KEY=pk_YOUR_KEY_HERE
CLICKUP_LIST_ID=YOUR_LIST_ID
```

### Step 4 — Customize for your profile (the important bit)

Open [`src/trigger/pm-job-hunt/profile.ts`](src/trigger/pm-job-hunt/profile.ts) — **this is the only file you need to edit**.

```ts
// High weight (15 pts) — your core USP / niche skills
export const HIGH_WEIGHT_KEYWORDS = [
  "generative ai", "llm", "fintech", "0 to 1", ...
];

// Medium weight (8 pts) — relevant experience you have
export const MEDIUM_WEIGHT_KEYWORDS = [
  "b2b", "enterprise", "product strategy", ...
];

// Low weight (3 pts) — general skills most candidates have
export const LOW_WEIGHT_KEYWORDS = [
  "product manager", "agile", "sql", ...
];

// Search queries sent to Adzuna (keep to 4–6 to stay in free tier)
export const SEARCH_QUERIES = [
  "senior product manager",
  "principal product manager",
  ...
];
```

Replace the keywords with skills and domains from your actual CV. The scoring engine will automatically weight jobs that use those keywords more highly.

### Step 5 — Test locally

```bash
npm run dev
```

This starts the Trigger.dev dev server. Open your [Trigger.dev dashboard](https://cloud.trigger.dev), navigate to your project, and trigger a manual test run of `fetch-pm-jobs`. Watch the logs in your terminal in real time.

### Step 6 — Deploy to production

**Before deploying**, add all five environment variables to the Trigger.dev dashboard:

1. Go to [cloud.trigger.dev](https://cloud.trigger.dev) → your project → **Environment Variables**
2. Add every key from your `.env` file to both **Staging** and **Production**

This is the most common cause of production failures — the automation runs fine locally but fails in production because the env vars were never added to the dashboard.

Then deploy:

```bash
npm run deploy
```

After deploying, check the **Schedules** tab in your Trigger.dev dashboard to confirm the daily cron (`30 23 * * *` = 5:00 AM IST) is registered. Trigger one manual run to verify end-to-end.

---

## Environment Variables

| Variable | Where to get it |
|---|---|
| `TRIGGER_SECRET_KEY` | Trigger.dev → Project → API Keys |
| `TRIGGER_PROJECT_ID` | Trigger.dev → Project → Settings |
| `ADZUNA_APP_ID` | developer.adzuna.com → My Apps → Access Details |
| `ADZUNA_API_KEY` | developer.adzuna.com → My Apps → Access Details |
| `CLICKUP_API_KEY` | ClickUp → Settings → Apps → API Token |
| `CLICKUP_LIST_ID` | ClickUp List URL: the number after `/l/` |

---

## Customization

**Change the country**
In [`fetch-jobs.ts`](src/trigger/pm-job-hunt/fetch-jobs.ts), replace `/in/` in the Adzuna URL with your country code:
- `/gb/` — United Kingdom
- `/us/` — United States
- `/au/` — Australia
- Full list at [developer.adzuna.com/docs](https://developer.adzuna.com/docs)

**Change the schedule**
In [`fetch-jobs.ts`](src/trigger/pm-job-hunt/fetch-jobs.ts), edit the `cron` field on the `schedules.task`. The current value `"30 23 * * *"` is 11:30 PM UTC = 5:00 AM IST.

**Change the score thresholds**
- "Promising" cutoff (Urgent priority): edit `score >= 70` in [`post-to-clickup.ts`](src/trigger/pm-job-hunt/post-to-clickup.ts)
- "Good Match" cutoff (High priority): edit `score >= 50`

**Add more search queries**
Add entries to `SEARCH_QUERIES` in [`profile.ts`](src/trigger/pm-job-hunt/profile.ts). Each query costs 1 Adzuna API request — stay within 6 queries to keep a comfortable buffer under the 250 req/day free limit.

---

## Tech Stack

- **TypeScript** + Node.js
- **[Trigger.dev v4](https://trigger.dev)** — scheduled tasks, batch triggers, idempotency keys
- **[Adzuna Jobs API](https://developer.adzuna.com)** — job listings with India coverage
- **[ClickUp REST API v2](https://clickup.com/api)** — task creation and deduplication

---

## License

MIT
