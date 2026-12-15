import OpenAI from 'openai';
import { HttpError } from './errors.js';

const send = (res, status, code, message) => res.status(status).json({ error: { code, message } });

// Express 5 forwards rejected async handlers here, so routes need no try/catch.
export function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) return send(res, err.status, err.code, err.message);
  if (err.type === 'entity.parse.failed') return send(res, 400, 'INVALID_JSON', 'Request body is not valid JSON');
  if (err.type === 'entity.too.large') return send(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');

  if (err instanceof OpenAI.APIError) {
    req.log.error({ err, upstreamStatus: err.status }, 'LLM provider error');
    // Providers disagree on codes (Gemini sends 400 for a bad key), so pass their message through.
    return send(res, err.status === 429 ? 503 : 502, 'LLM_UNAVAILABLE', `LLM provider error: ${err.message}`);
  }

  req.log.error({ err }, 'unhandled error');
  return send(res, 500, 'INTERNAL_ERROR', 'Something went wrong');
}
