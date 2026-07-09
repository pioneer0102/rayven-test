import { promises as fs } from "node:fs";
import path from "node:path";
import { RunbookIndex } from "./types.js";

export const INDEX_FILE = path.resolve(process.cwd(), ".runbook-index.json");

export async function saveIndex(index: RunbookIndex): Promise<void> {
  await fs.writeFile(INDEX_FILE, JSON.stringify(index, null, 2), "utf8");
}

export async function loadIndex(): Promise<RunbookIndex | null> {
  try {
    const raw = await fs.readFile(INDEX_FILE, "utf8");
    return JSON.parse(raw) as RunbookIndex;
  } catch {
    return null;
  }
}
