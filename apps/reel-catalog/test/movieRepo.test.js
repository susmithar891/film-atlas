import test from 'node:test';
import assert from 'node:assert';
import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createMovieRepo } from '../src/movieRepo.js';

test('pagination caps page size and returns shape', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-catalog-test-'));
  const moviesPath = path.join(dir, 'm.sqlite');
  const ratingsPath = path.join(dir, 'r.sqlite');

  const m = new Database(moviesPath);
  m.exec(`
    CREATE TABLE movies (
      movie_id INTEGER PRIMARY KEY,
      imdb_id TEXT NOT NULL UNIQUE,
      title TEXT,
      description TEXT,
      release_date TEXT,
      budget INTEGER,
      runtime INTEGER,
      original_language TEXT,
      genres TEXT
    );
    CREATE TABLE production_companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      movie_id INTEGER NOT NULL,
      name TEXT NOT NULL
    );
  `);
  const ins = m.prepare(
    `INSERT INTO movies (movie_id, imdb_id, title, genres, release_date, budget)
     VALUES (?,?,?,?,?,?)`
  );
  for (let i = 1; i <= 55; i++) {
    ins.run(i, `tt000${String(i).padStart(4, '0')}`, `T${i}`, 'Drama', '2000-06-15', 1000 + i);
  }

  const rt = new Database(ratingsPath);
  rt.exec(`CREATE TABLE ratings (movieId INTEGER, rating REAL);`);
  rt.prepare('INSERT INTO ratings VALUES (?,?)').run(1, 4);
  rt.prepare('INSERT INTO ratings VALUES (?,?)').run(1, 2);

  const repo = createMovieRepo(m, rt);
  const first = repo.listMovies(1);
  assert.strictEqual(first.movies.length, 50);
  assert.strictEqual(first.total, 55);
  const second = repo.listMovies(2);
  assert.strictEqual(second.movies.length, 5);

  const byYear = repo.moviesByYear(2000, 1, false);
  assert.ok(byYear.movies.length >= 1);
  const desc = repo.moviesByYear(2000, 1, true);
  assert.ok(desc.movies.length >= 1);

  const detail = repo.movieByImdb('tt0000001');
  assert.strictEqual(detail.title, 'T1');
  assert.strictEqual(detail.average_rating, 3);

  m.close();
  rt.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
