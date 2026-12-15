export function cosineSimilarity(a, b) {
  if (a.length !== b.length) throw new Error(`Vector length mismatch: ${a.length} vs ${b.length}`);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / Math.sqrt(normA * normB) : 0;
}

export function topK(queryVector, rows, k) {
  return rows
    .map((row) => ({ ...row, score: cosineSimilarity(queryVector, row.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
