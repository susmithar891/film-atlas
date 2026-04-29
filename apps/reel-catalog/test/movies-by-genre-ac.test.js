import test from 'node:test';
import assert from 'node:assert';
import http from 'http';
import { createApp } from '../src/app.js';

test('README AC: movies by genre — endpoint, pagination, columns, genre filter', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => resolve());
    server.on('error', reject);
  });
  const { port } = server.address();
  const genre = 'Comedy';
  const base = `http://127.0.0.1:${port}/movies/by-genre/${encodeURIComponent(genre)}`;

  try {
    const r1 = await fetch(`${base}?page=1`);
    assert.strictEqual(r1.status, 200);
    const d1 = await r1.json();
    assert.strictEqual(d1.genre, genre);
    assert.strictEqual(d1.per_page, 50);
    assert.strictEqual(d1.page, 1);
    assert.strictEqual(d1.movies.length, 50);
    assert.ok(d1.total >= 50);

    for (const m of d1.movies) {
      assert.ok(m.imdb_id && typeof m.imdb_id === 'string');
      assert.ok(m.title);
      assert.ok(Array.isArray(m.genres));
      assert.ok(
        m.genres.includes(genre),
        'each row should include the requested genre'
      );
      assert.ok('release_date' in m);
      assert.ok('budget' in m);
      if (m.budget !== null) assert.strictEqual(typeof m.budget, 'number');
    }

    const r2 = await fetch(`${base}?page=2`);
    assert.strictEqual(r2.status, 200);
    const d2 = await r2.json();
    assert.strictEqual(d2.page, 2);
    assert.strictEqual(d2.movies.length, 50);
    assert.notStrictEqual(d1.movies[0].imdb_id, d2.movies[0].imdb_id);

    const hyphen = await fetch(
      `http://127.0.0.1:${port}/movies/by-genre/${encodeURIComponent('Film-Noir')}?page=1`
    );
    assert.strictEqual(hyphen.status, 200);
    const dh = await hyphen.json();
    assert.ok(dh.total >= 1);
    assert.ok(dh.movies.every((m) => m.genres.includes('Film-Noir')));
  } finally {
    await new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  }
});
