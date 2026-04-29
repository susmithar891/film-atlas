import test from 'node:test';
import assert from 'node:assert';
import http from 'http';
import Database from 'better-sqlite3';
import { createApp } from '../src/app.js';
import { moviesDbPath } from '../src/config.js';

function expectedImdbOrder(year, page, descending) {
  const dir = descending ? 'DESC' : 'ASC';
  const limit = 50;
  const offset = (page - 1) * limit;
  const db = new Database(moviesDbPath, { readonly: true });
  const rows = db
    .prepare(
      `SELECT imdb_id FROM movies
       WHERE release_date IS NOT NULL AND strftime('%Y', release_date) = ?
       ORDER BY release_date ${dir}, title ${dir}
       LIMIT ? OFFSET ?`
    )
    .all(String(year), limit, offset);
  db.close();
  return rows.map((r) => r.imdb_id);
}

test('README AC: movies by year — endpoint, pagination, columns, chronological / desc', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => resolve());
    server.on('error', reject);
  });
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/movies/by-year/1995`;

  try {
    const r1 = await fetch(`${base}?page=1`);
    assert.strictEqual(r1.status, 200);
    const d1 = await r1.json();
    assert.strictEqual(d1.year, 1995);
    assert.strictEqual(d1.per_page, 50);
    assert.strictEqual(d1.page, 1);
    assert.strictEqual(d1.movies.length, 50);
    assert.ok(d1.total >= 50);

    for (const m of d1.movies) {
      assert.ok(m.imdb_id && typeof m.imdb_id === 'string');
      assert.ok(m.title);
      assert.ok(Array.isArray(m.genres));
      assert.ok('release_date' in m);
      assert.ok('budget' in m);
      if (m.budget !== null) assert.strictEqual(typeof m.budget, 'number');
    }

    assert.deepStrictEqual(
      d1.movies.map((m) => m.imdb_id),
      expectedImdbOrder(1995, 1, false),
      'chronological order matches SQL'
    );

    const rAsc = await fetch(`${base}?page=2`);
    const dAsc = await rAsc.json();
    assert.strictEqual(dAsc.page, 2);
    assert.strictEqual(dAsc.movies.length, 50);
    assert.deepStrictEqual(dAsc.movies.map((m) => m.imdb_id), expectedImdbOrder(1995, 2, false));

    const rDesc = await fetch(`${base}?page=1&order=desc`);
    assert.strictEqual(rDesc.status, 200);
    const dd = await rDesc.json();
    assert.strictEqual(dd.movies.length, 50);
    assert.deepStrictEqual(dd.movies.map((m) => m.imdb_id), expectedImdbOrder(1995, 1, true));

    const rSort = await fetch(`${base}?page=1&sort=desc`);
    assert.strictEqual(rSort.status, 200);

    const bad = await fetch(`http://127.0.0.1:${port}/movies/by-year/99`);
    assert.strictEqual(bad.status, 400);
  } finally {
    await new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  }
});
