import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runAgent } from "../agent/runAgent.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, "public");

app.use(express.static(publicDir));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "rayven-oncall-web" });
});

app.post("/api/ask", async (req, res) => {
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";

  if (!prompt) {
    res.status(400).json({ ok: false, error: "prompt is required" });
    return;
  }

  try {
    const answer = await runAgent(prompt);
    res.json({ ok: true, answer });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";
    res.status(500).json({ ok: false, error: message });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

const port = Number(process.env.WEB_PORT ?? 8787);
app.listen(port, () => {
  console.log(`Web UI running: http://localhost:${port}`);
});
