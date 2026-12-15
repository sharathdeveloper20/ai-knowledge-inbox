import { config } from '../config.js';
import { saveItem } from '../db.js';
import { logger } from '../logger.js';
import { chunkText } from './chunker.js';
import { fetchPage } from './fetchPage.js';
import { embed } from './llm.js';

const noteTitle = (text) => {
  const firstLine = text.split('\n')[0].trim();
  return firstLine.length > 60 ? `${firstLine.slice(0, 57)}...` : firstLine;
};

async function toDocument({ type, content }) {
  if (type === 'note') return { sourceType: 'note', title: noteTitle(content), content, rawContent: content };
  const page = await fetchPage(content);
  return {
    sourceType: 'url',
    url: content,
    title: page.title,
    content: page.text.slice(0, config.limits.pageChars),
    rawContent: page.raw,
  };
}

export async function ingest(input) {
  const doc = await toDocument(input);
  const texts = chunkText(doc.content, config.chunk);
  const embeddings = await embed(texts);
  const item = saveItem(doc, texts.map((text, i) => ({ text, embedding: embeddings[i] })));
  logger.info({ itemId: item.id, sourceType: item.sourceType, chunks: texts.length }, 'item ingested');
  return item;
}
