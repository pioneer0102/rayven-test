export type RunbookChunk = {
  id: string;
  source: string;
  heading: string;
  text: string;
  embedding: number[];
};

export type RunbookIndex = {
  createdAt: string;
  embeddingModel: string;
  chunks: RunbookChunk[];
};
