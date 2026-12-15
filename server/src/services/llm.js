import OpenAI from 'openai';
import { config } from '../config.js';

if (!config.llm.apiKey) throw new Error('LLM_API_KEY is not set. Copy server/.env.example to server/.env and add a key.');

// One OpenAI-compatible client: works with Gemini (default, free tier) or OpenAI by env vars alone.
const client = new OpenAI({ apiKey: config.llm.apiKey, baseURL: config.llm.baseURL, maxRetries: 2 });

const EMBED_BATCH = 50;

export async function embed(texts) {
  const vectors = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH) {
    const res = await client.embeddings.create({
      model: config.llm.embeddingModel,
      input: texts.slice(i, i + EMBED_BATCH),
    });
    vectors.push(...res.data.map((d) => d.embedding));
  }
  return vectors;
}

export async function complete(system, user) {
  const res = await client.chat.completions.create({
    model: config.llm.chatModel,
    temperature: 0.2,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
  });
  return res.choices[0]?.message?.content?.trim() ?? '';
}
