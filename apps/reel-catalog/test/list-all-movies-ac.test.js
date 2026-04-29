import test from 'node:test';
import assert from 'node:assert';
import http from 'http';
import { createApp } from '../src/app.js';

test('README AC: list all movies — endpoint, pagination, columns, budget in dollars', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => resolve());
    server.on('error', reject);
  });
  const { port } = server.address();

  try {
    const r1 = await fetch(`http://127.0.0.1:${port}/movies?page=1`);
    assert.strictEqual(r1.status, 200, 'endpoint responds 200');
    const d1 = await r1.json();

    assert.strictEqual(d1.per_page, 50, '50 movies per page');
    assert.strictEqual(d1.page, 1);
    assert.strictEqual(d1.movies.length, 50);
    assert.ok(typeof d1.total === 'number' && d1.total >= 50, 'total count present');

    for (const m of d1.movies) {
      assert.ok(m.imdb_id && typeof m.imdb_id === 'string', 'imdb id');
      assert.ok(m.title && typeof m.title === 'string', 'title');
      assert.ok(Array.isArray(m.genres), 'genres');
      assert.ok('release_date' in m, 'release date column');
      assert.ok('budget' in m, 'budget column');
      if (m.budget !== null) {
        assert.strictEqual(
          typeof m.budget,
          'number',
          'budget is a number (dollars), not a string'
        );
        assert.ok(Number.isInteger(m.budget), 'budget stored as whole dollars when set');
      }
    }

    const r2 = await fetch(`http://127.0.0.1:${port}/movies?page=2`);
    assert.strictEqual(r2.status, 200);
    const d2 = await r2.json();
    assert.strictEqual(d2.page, 2, 'page query param');
    assert.strictEqual(d2.movies.length, 50);
    assert.notStrictEqual(d1.movies[0].imdb_id, d2.movies[0].imdb_id, 'page 2 differs from page 1');
  } finally {
    await new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  }
});
