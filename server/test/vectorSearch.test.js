import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cosineSimilarity, topK } from '../src/services/vectorSearch.js';

test('cosine similarity basics', () => {
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([0, 0], [1, 1]), 0);
  assert.throws(() => cosineSimilarity([1], [1, 2]));
});

test('topK returns the k most similar rows, best first', () => {
  const rows = [
    { id: 'a', embedding: [0, 1] },
    { id: 'b', embedding: [1, 0.1] },
    { id: 'c', embedding: [1, 0] },
  ];
  assert.deepEqual(topK([1, 0], rows, 2).map((r) => r.id), ['c', 'b']);
});
