import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

mkdirSync(dirname(config.dbPath), { recursive: true });
const db = new DatabaseSync(config.dbPath);

db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS items (
    id          INTEGER PRIMARY KEY,
    source_type TEXT NOT NULL CHECK (source_type IN ('note', 'url')),
    title       TEXT NOT NULL,
    url         TEXT,
    content     TEXT NOT NULL, -- cleaned text that gets chunked
    raw_content TEXT NOT NULL, -- exactly what was submitted or fetched (HTML for URLs)
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE TABLE IF NOT EXISTS chunks (
    id        INTEGER PRIMARY KEY,
    item_id   INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    position  INTEGER NOT NULL,
    text      TEXT NOT NULL,
    embedding BLOB NOT NULL
  );
`);

const insertItemStmt = db.prepare(
  'INSERT INTO items (source_type, title, url, content, raw_content) VALUES (?, ?, ?, ?, ?)',
);
const insertChunkStmt = db.prepare(
  'INSERT INTO chunks (item_id, position, text, embedding) VALUES (?, ?, ?, ?)',
);

const toBlob = (vector) => new Uint8Array(Float32Array.from(vector).buffer);
const fromBlob = (blob) => new Float32Array(blob.slice().buffer);

/** Inserts an item and its embedded chunks atomically, so a failure never leaves a half-indexed item. */
export function saveItem({ sourceType, title, url, content, rawContent }, chunks) {
  db.exec('BEGIN');
  try {
    const { lastInsertRowid: itemId } = insertItemStmt.run(sourceType, title, url ?? null, content, rawContent);
    chunks.forEach((chunk, position) => insertChunkStmt.run(itemId, position, chunk.text, toBlob(chunk.embedding)));
    db.exec('COMMIT');
    return getItem(Number(itemId));
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const itemColumns = `
  i.id, i.source_type AS sourceType, i.title, i.url, i.created_at AS createdAt,
  substr(i.content, 1, 200) AS preview,
  (SELECT COUNT(*) FROM chunks c WHERE c.item_id = i.id) AS chunkCount`;

export function getItem(id) {
  return db.prepare(`SELECT ${itemColumns} FROM items i WHERE i.id = ?`).get(id);
}

// shortcut: no pagination, fine for one user's inbox; add limit/cursor past a few thousand items.
export function listItems() {
  return db.prepare(`SELECT ${itemColumns} FROM items i ORDER BY i.id DESC`).all();
}

// shortcut: loads every embedding per query (brute force); swap for sqlite-vec/pgvector past ~100k chunks.
export function allChunks() {
  return db
    .prepare(`
      SELECT c.id, c.item_id AS itemId, c.text, c.embedding,
             i.title, i.url, i.source_type AS sourceType
      FROM chunks c JOIN items i ON i.id = c.item_id`)
    .all()
    .map((row) => ({ ...row, embedding: fromBlob(row.embedding) }));
}
