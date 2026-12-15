export const config = {
  port: Number(process.env.PORT ?? 3001),
  dbPath: process.env.DB_PATH ?? 'data/inbox.db',
  llm: {
    apiKey: process.env.LLM_API_KEY,
    baseURL: process.env.LLM_BASE_URL ?? 'https://generativelanguage.googleapis.com/v1beta/openai/',
    chatModel: process.env.CHAT_MODEL ?? 'gemini-3.5-flash',
    embeddingModel: process.env.EMBEDDING_MODEL ?? 'gemini-embedding-001',
  },
  chunk: { maxChars: 800, overlap: 100 },
  retrieval: { topK: 5 },
  limits: { noteChars: 20_000, pageChars: 200_000, questionChars: 1_000 },
};
