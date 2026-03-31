import { defineConfig } from "@trigger.dev/sdk/v3";

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_ID ?? "proj_miuurtvsufxeaeiglwiy",
  runtime: "node",
  logLevel: "log",
  maxDuration: 300, // 5 minutes — enough for RSS fetching + ClickUp posting
  dirs: ["./src/trigger"],
});
