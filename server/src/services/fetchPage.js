import { Readability } from '@mozilla/readability';
import { JSDOM, VirtualConsole } from 'jsdom';
import { HttpError } from '../errors.js';

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 5_000_000;

const fetchFailed = (message) => new HttpError(422, 'URL_FETCH_FAILED', message);

// shortcut: no private-IP (SSRF) blocking, fine for a local single-user app; add before exposing publicly.
export async function fetchPage(url) {
  let res;
  try {
    res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KnowledgeInbox/1.0)' },
    });
  } catch (err) {
    throw fetchFailed(`Could not reach ${url}: ${err.cause?.code ?? err.message}`);
  }
  if (!res.ok) throw fetchFailed(`${url} responded with HTTP ${res.status}`);

  const type = res.headers.get('content-type') ?? '';
  if (!/text\/(html|plain)/.test(type)) throw fetchFailed(`Unsupported content type "${type}"; only HTML and plain text pages`);

  const body = await res.text();
  if (body.length > MAX_BYTES) throw fetchFailed('Page is larger than 5 MB');

  if (type.includes('text/plain')) return { title: url, text: body, raw: body };

  const dom = new JSDOM(body, { url, virtualConsole: new VirtualConsole() });
  const article = new Readability(dom.window.document).parse();
  const text = (article?.textContent ?? dom.window.document.body?.textContent ?? '').trim();
  if (!text) throw fetchFailed('No readable text found on the page');
  return { title: article?.title || dom.window.document.title || url, text, raw: body };
}
