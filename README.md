# AI Knowledge Inbox

Save notes and URLs, then ask questions over them. Answers come from a small RAG pipeline and cite the saved sources they used.

- **Backend:** Node 22 + Express 5, SQLite (`node:sqlite`, built in), OpenAI SDK
- **Frontend:** React 19 + Vite, plain CSS
- **AI:** Google Gemini free tier by default (`gemini-embedding-001` and `gemini-3.5-flash`), called through Gemini's OpenAI-compatible endpoint. OpenAI works by changing env vars only.

## Run locally

Requires **Node ≥ 22.13** (for the built-in `node:sqlite`).

1. Get a free Gemini API key at https://aistudio.google.com/apikey.
2. Install and configure:

   ```bash
   npm install
   cp server/.env.example server/.env   # then set LLM_API_KEY
   ```

3. Start each process in its own terminal:

   ```bash
   npm run dev:server   # API on http://localhost:3001
   npm run dev:web      # UI on http://localhost:5173 (proxies /api to the server)
   ```

4. Run the tests with `npm test`.

To use OpenAI instead, set `LLM_BASE_URL=https://api.openai.com/v1`, `CHAT_MODEL=gpt-4o-mini` and `EMBEDDING_MODEL=text-embedding-3-small`. Because changing the embedding model changes the vector size, delete `server/data/inbox.db` when you switch.

## API

Every error has the shape `{ "error": { "code": "...", "message": "..." } }`.

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /ingest` | `{ "type": "note" \| "url", "content": "text or https URL" }` | `201 { item }` | `400` invalid input or JSON, `422` URL could not be fetched or read, `502`/`503` LLM provider failed or rate-limited |
| `GET /items` | none | `200 { items: [{ id, sourceType, title, url, createdAt, preview, chunkCount }] }` | none |
| `POST /query` | `{ "question": "..." }` | `200 { answer, sources: [{ ref, itemId, title, sourceType, url, snippet, score }] }` | `400`, `502`/`503` |

In the answer, `[n]` refers to the entry in `sources` whose `ref` is `n`.

## How it works

```
ingest: validate → (url: fetch + Readability extract) → chunk → embed (batched) → one SQLite transaction (item + chunks)
query:  validate → embed question → cosine similarity over all chunks → top 5 → numbered context + question to LLM → answer + sources
```

```
server/src
  routes/api.js        HTTP layer only: parse, call a service, respond
  validation.js        request body validation (trust boundary)
  errorHandler.js      maps errors to status codes and a JSON shape
  services/
    ingest.js          ingestion pipeline
    answer.js          retrieval + prompt + LLM call
    chunker.js         chunking (pure, unit tested)
    vectorSearch.js    cosine similarity + top-k (pure, unit tested)
    fetchPage.js       URL fetch + readable-text extraction
    llm.js             the only file that talks to the LLM provider
  db.js                schema + queries
web/src
  api.js               fetch wrapper that turns error JSON into Error.message
  App.jsx              owns the items list; components hold their own form state
  components/          AddItemForm, ItemList, AskPanel
```

## Design decisions and tradeoffs

**Chunking.** Chunks are about 800 characters, split on sentence and paragraph boundaries, with about 100 characters of overlap.

- Sentence boundaries keep each chunk coherent, so its embedding means something.
- The overlap keeps a fact that falls across a boundary findable from either side.
- 800 characters (roughly 150–200 tokens) is small enough for precise retrieval yet large enough to carry context. Five such chunks keep the prompt small.
- Runs of text with no sentence break are hard-split so the size limit always holds.
- A token-aware or semantic splitter (for example, by headings) would be better for long structured documents, but it isn't worth the complexity here.

**Vector store.** Embeddings are stored as `Float32` BLOBs in SQLite, and every query compares against all of them in JavaScript.

- There is one file and no extra service, and SQLite already holds the items, so item and chunk writes share one transaction. A failed embedding call never leaves a half-indexed item.
- For one user's inbox (thousands of chunks), a full scan takes milliseconds.

**Raw and clean content are both stored.** `raw_content` keeps exactly what was submitted or fetched (the full HTML for URLs), so items can be re-chunked or re-extracted later without refetching. `content` holds the Readability-extracted text that is actually chunked and embedded.

**Ingestion is synchronous** inside the request: the client waits for fetch, chunking and embedding to finish. This keeps the flow simple and gives the user an error right away, which suits short notes and single pages.

**One LLM client behind `llm.js`.** Because both providers speak the OpenAI protocol, switching providers is a config change, and the SDK retries for free (2 retries with backoff).

**Grounding.** The system prompt limits the model to the numbered sources and tells it to say when the answer isn't there. The API returns all retrieved chunks with their similarity scores, so you can see why an answer was given.

**Logging.** `pino` writes JSON logs. `pino-http` adds a per-request log line with a request id. Ingest and query log their item id, chunk counts and top similarity score.

## What breaks at scale

- **Brute-force search** is O(chunks) per query, and every embedding is loaded into memory. It is fine up to roughly 100k chunks; beyond that, latency and memory grow.
- **Synchronous ingestion** holds an HTTP request open through a page fetch and embedding calls. Large pages or slow sites approach timeouts, and LLM rate limits surface directly to the user.
- **SQLite** is single-writer. That is fine for one user, but not for many concurrent writers.
- **No deduplication.** Saving the same URL twice indexes it twice.
- **No score threshold.** The top 5 chunks are always sent, even if they are irrelevant. The prompt guards against this, but it wastes tokens.
- **Changing the embedding model** invalidates every stored vector, because sizes and vector spaces differ.

## What I'd change for production

- Move to Postgres with pgvector (or sqlite-vec) and an ANN index (HNSW).
- Run ingestion as a background job queue (for example, BullMQ) with `pending/ready/failed` item status, retries and rate limiting toward the LLM.
- Add SSRF protection for URL fetches: block private and loopback IPs, limit redirects and stream with a byte cap. This is currently a marked shortcut in `fetchPage.js`.
- Store `embedding_model` per chunk and support re-embedding migrations.
- Use hybrid retrieval (BM25 plus vectors), a reranker, a minimum-score cutoff and dedup by content hash.
- Add streaming answers, pagination on `/items`, delete and edit, and auth with per-user data.
- Add an eval set of questions with expected sources to measure retrieval quality when tuning chunk size or top-k.
