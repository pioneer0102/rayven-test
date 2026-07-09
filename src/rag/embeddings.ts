import OpenAI from "openai";
import { getConfig } from "../config.js";

export async function createEmbedding(openai: OpenAI, input: string): Promise<number[]> {
  const config = getConfig();
  const response = await openai.embeddings.create({
    model: config.OPENAI_EMBEDDING_MODEL,
    input,
  });
  return response.data[0]?.embedding ?? [];
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] ** 2;
    normB += b[i] ** 2;
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
