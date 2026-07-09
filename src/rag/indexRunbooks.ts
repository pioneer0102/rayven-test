import { promises as fs } from "node:fs";
import path from "node:path";
import OpenAI from "openai";
import { getConfig } from "../config.js";
import { chunkMarkdown } from "./chunk.js";
import { createEmbedding } from "./embeddings.js";
import { saveIndex } from "./indexStore.js";
import { RunbookChunk } from "./types.js";

async function collectMarkdownFiles(dirPath: string): Promise<string[]> {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectMarkdownFiles(full)));
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(full);
    }
  }

  return files;
}

async function main() {
  const config = getConfig();
  const openai = new OpenAI({ apiKey: config.OPENAI_API_KEY });
  const runbooksDir = path.resolve(process.cwd(), "runbooks");
  const files = await collectMarkdownFiles(runbooksDir);

  if (files.length === 0) {
    throw new Error("No markdown files found in runbooks/ directory.");
  }

  const chunks: RunbookChunk[] = [];

  for (const filePath of files) {
    const source = path.relative(process.cwd(), filePath);
    const content = await fs.readFile(filePath, "utf8");
    const split = chunkMarkdown(source, content);

    for (const section of split) {
      const embedding = await createEmbedding(openai, `${section.heading}\n\n${section.text}`);
      chunks.push({
        id: section.id,
        source,
        heading: section.heading,
        text: section.text,
        embedding,
      });
    }
  }

  await saveIndex({
    createdAt: new Date().toISOString(),
    embeddingModel: config.OPENAI_EMBEDDING_MODEL,
    chunks,
  });

  console.log(`Indexed ${chunks.length} chunks from ${files.length} files.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
