import test from 'node:test';
import assert from 'node:assert';
import http from 'http';
import Database from 'better-sqlite3';
import { createApp } from '../src/app.js';
import { ratingsDbPath } from '../src/config.js';

test('README AC: movie details — fields, budget dollars, rating from ratings DB', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => resolve());
    server.on('error', reject);
  });
  const { port } = server.address();

  const ratingsDb = new Database(ratingsDbPath, { readonly: true });
  const expectedAvg = ratingsDb
    .prepare('SELECT ROUND(AVG(rating), 2) AS a FROM ratings WHERE movieId = 1')
    .get().a;
  ratingsDb.close();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/movies/tt0114709`);
    assert.strictEqual(res.status, 200);
    const d = await res.json();

    assert.strictEqual(d.imdb_id, 'tt0114709');
    assert.ok(typeof d.title === 'string' && d.title.length > 0);
    assert.ok('description' in d);
    assert.ok('release_date' in d);
    assert.ok('budget' in d);
    if (d.budget !== null) {
      assert.strictEqual(typeof d.budget, 'number');
    }
    assert.ok('runtime' in d);
    assert.strictEqual(d.average_rating, expectedAvg, 'average_rating matches ratings DB');
    assert.ok(Array.isArray(d.genres) && d.genres.length > 0);
    assert.ok('original_language' in d);
    assert.ok(Array.isArray(d.production_companies), 'production companies');

    const resNum = await fetch(`http://127.0.0.1:${port}/movies/114709`);
    assert.strictEqual(resNum.status, 200);
    const d2 = await resNum.json();
    assert.strictEqual(d2.imdb_id, 'tt0114709');
    assert.strictEqual(d2.average_rating, expectedAvg);

    const missing = await fetch(`http://127.0.0.1:${port}/movies/tt999999999`);
    assert.strictEqual(missing.status, 404);
  } finally {
    await new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  }
});
