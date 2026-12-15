import { config } from '../config.js';
import { allChunks } from '../db.js';
import { logger } from '../logger.js';
import { complete, embed } from './llm.js';
import { topK } from './vectorSearch.js';

const SYSTEM_PROMPT = `You answer questions using ONLY the numbered sources provided.
Cite every claim inline with its source number, e.g. [1] or [2][3].
If the sources do not contain the answer, say you could not find it in the saved content. Do not use outside knowledge.`;

const buildPrompt = (question, hits) =>
  `Sources:\n\n${hits.map((h, i) => `[${i + 1}] ${h.title}\n${h.text}`).join('\n\n')}\n\nQuestion: ${question}`;

export async function answerQuestion(question) {
  const rows = allChunks();
  if (rows.length === 0) return { answer: 'Nothing is saved yet. Add a note or URL first.', sources: [] };

  const [queryVector] = await embed([question]);
  const hits = topK(queryVector, rows, config.retrieval.topK);
  const answer = await complete(SYSTEM_PROMPT, buildPrompt(question, hits));
  logger.info({ chunksSearched: rows.length, topScore: hits[0]?.score }, 'question answered');

  return {
    answer,
    sources: hits.map((h, i) => ({
      ref: i + 1,
      itemId: h.itemId,
      title: h.title,
      sourceType: h.sourceType,
      url: h.url,
      snippet: h.text,
      score: Number(h.score.toFixed(4)),
    })),
  };
}
