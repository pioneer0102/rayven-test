import OpenAI from "openai";
import { createEmbedding, cosineSimilarity } from "../rag/embeddings.js";
import { loadIndex } from "../rag/indexStore.js";
import { ToolResult } from "./types.js";

function lexicalScore(query: string, text: string): number {
  const queryTerms = query.toLowerCase().split(/\W+/).filter(Boolean);
  const textLower = text.toLowerCase();
  if (queryTerms.length === 0) {
    return 0;
  }

  let hit = 0;
  for (const term of queryTerms) {
    if (textLower.includes(term)) {
      hit += 1;
    }
  }
  return hit / queryTerms.length;
}

export async function searchRunbook(
  openai: OpenAI,
  args: { query: string; topK?: number },
): Promise<ToolResult> {
  const index = await loadIndex();
  if (!index) {
    return {
      ok: false,
      summary: "Runbook index not found. Run `npm run index:runbooks` first.",
      data: [],
    };
  }

  const topK = Math.min(Math.max(args.topK ?? 3, 1), 8);

  let queryEmbedding: number[] = [];
  try {
    queryEmbedding = await createEmbedding(openai, args.query);
  } catch {
    queryEmbedding = [];
  }

  const scored = index.chunks
    .map((chunk) => {
      const semantic = cosineSimilarity(queryEmbedding, chunk.embedding);
      const lexical = lexicalScore(args.query, `${chunk.heading}\n${chunk.text}`);
      const score = semantic > 0 ? semantic * 0.8 + lexical * 0.2 : lexical;
      return {
        score,
        chunk,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((entry) => ({
      source: entry.chunk.source,
      heading: entry.chunk.heading,
      snippet: entry.chunk.text.slice(0, 300),
      score: Number(entry.score.toFixed(4)),
    }));

  return {
    ok: true,
    summary: `Found ${scored.length} runbook sections for query.`,
    data: scored,
  };
}
