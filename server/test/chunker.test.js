import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunkText } from '../src/services/chunker.js';

test('empty text gives no chunks', () => {
  assert.deepEqual(chunkText('   \n\n '), []);
});

test('short text is one chunk', () => {
  assert.deepEqual(chunkText('Hello world. Second sentence.'), ['Hello world. Second sentence.']);
});

test('long text: chunks respect maxChars, overlap, and keep every word', () => {
  const sentences = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} talks about topic ${i}.`);
  const text = sentences.join(' ') + '\n\n' + 'x'.repeat(2000); // includes an unbreakable run
  const chunks = chunkText(text, { maxChars: 300, overlap: 50 });

  assert.ok(chunks.length > 5);
  for (const c of chunks) assert.ok(c.length <= 300, `chunk too long: ${c.length}`);
  for (const s of sentences) assert.ok(chunks.some((c) => c.includes(s)), `lost: ${s}`);
  // overlap: the next chunk repeats the end of the previous one
  assert.ok(chunks[1].includes(chunks[0].split(' ').slice(-3).join(' ')));
});
