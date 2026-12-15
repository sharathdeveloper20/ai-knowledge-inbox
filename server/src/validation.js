import { config } from './config.js';
import { badRequest } from './errors.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function parseIngestBody(body) {
  if (!isObject(body)) throw badRequest('Body must be a JSON object');
  const { type, content } = body;
  if (type !== 'note' && type !== 'url') throw badRequest('"type" must be "note" or "url"');
  if (typeof content !== 'string' || !content.trim()) throw badRequest('"content" must be a non-empty string');

  const trimmed = content.trim();
  if (type === 'note') {
    if (trimmed.length > config.limits.noteChars) throw badRequest(`Note exceeds ${config.limits.noteChars} characters`);
    return { type, content: trimmed };
  }

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw badRequest('"content" is not a valid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw badRequest('Only http(s) URLs are supported');
  return { type, content: url.href };
}

export function parseQueryBody(body) {
  if (!isObject(body)) throw badRequest('Body must be a JSON object');
  const { question } = body;
  if (typeof question !== 'string' || !question.trim()) throw badRequest('"question" must be a non-empty string');
  if (question.length > config.limits.questionChars) throw badRequest(`Question exceeds ${config.limits.questionChars} characters`);
  return { question: question.trim() };
}
