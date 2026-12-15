/**
 * Splits text into ~maxChars chunks on sentence boundaries, carrying `overlap`
 * characters of the previous chunk forward so facts spanning a boundary stay retrievable.
 */
export function chunkText(text, { maxChars = 800, overlap = 100 } = {}) {
  const clean = text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (!clean) return [];

  const sentences = clean
    .split(/\n\n+/)
    .flatMap((para) => para.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [para])
    .map((s) => s.trim())
    .filter(Boolean);

  // Room for the carried-over overlap plus a joining space, so no chunk exceeds maxChars.
  const pieceMax = maxChars - overlap - 1;
  const pieces = sentences.flatMap((s) =>
    s.length <= pieceMax ? [s] : s.match(new RegExp(`[\\s\\S]{1,${pieceMax}}`, 'g')),
  );

  const chunks = [];
  let current = '';
  for (const piece of pieces) {
    if (current && current.length + 1 + piece.length > maxChars) {
      chunks.push(current);
      const tail = current.slice(-overlap);
      current = tail.slice(tail.indexOf(' ') + 1); // start the overlap on a word boundary
    }
    current = current ? `${current} ${piece}` : piece;
  }
  if (current) chunks.push(current);
  return chunks;
}
