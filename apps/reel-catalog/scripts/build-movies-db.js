import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import { parse } from 'csv-parse/sync';
import '../src/loadEnv.js';
import { seedCsvDir, sqliteDataDir } from '../src/paths.js';

const seedDir = seedCsvDir();
const moviesCsv = path.join(seedDir, 'movies.csv');
const linksCsv = path.join(seedDir, 'links.csv');
const dataDir = sqliteDataDir();
const ratingsDbPath = path.join(dataDir, 'ratings.db');
const outDb = path.join(dataDir, 'movies.sqlite');

function imdbFromLinksId(n) {
  const s = String(n).replace(/\D/g, '');
  return `tt${s.padStart(7, '0')}`;
}

function yearFromTitle(title) {
  const m = /\((\d{4})\)\s*$/.exec(title);
  return m ? m[1] : null;
}

function releaseDateFromTitle(title) {
  const y = yearFromTitle(title);
  return y ? `${y}-01-01` : null;
}

function budgetFromRow(row) {
  const raw = row.budget;
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

if (!fs.existsSync(moviesCsv) || !fs.existsSync(linksCsv)) {
  console.error('Missing seed CSVs:', moviesCsv, linksCsv);
  console.error('Set MOVIELENS_CSV_DIR or add movies.csv + links.csv under data/movie-lens-sample/.');
  process.exit(1);
}

// Rebuild in place (do not unlink the file). Otherwise a running API server can keep
// an open fd to the old inode and keep serving rows with stale columns (e.g. budget).
const db = new Database(outDb);
db.exec(`
  PRAGMA foreign_keys = OFF;
  DROP TABLE IF EXISTS production_companies;
  DROP TABLE IF EXISTS movies;
  PRAGMA foreign_keys = ON;
`);

db.exec(`
  CREATE TABLE movies (
    movie_id INTEGER PRIMARY KEY,
    imdb_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    release_date TEXT,
    budget INTEGER,
    runtime INTEGER,
    original_language TEXT,
    genres TEXT
  );
  CREATE TABLE production_companies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    movie_id INTEGER NOT NULL REFERENCES movies(movie_id),
    name TEXT NOT NULL
  );
  CREATE INDEX idx_movies_release ON movies(release_date);
  CREATE INDEX idx_movies_genres ON movies(genres);
`);

const linksRows = parse(fs.readFileSync(linksCsv, 'utf8'), {
  columns: true,
  skip_empty_lines: true,
});
const imdbByMovieId = new Map();
for (const row of linksRows) {
  imdbByMovieId.set(Number(row.movieId), imdbFromLinksId(row.imdbId));
}

const movieRows = parse(fs.readFileSync(moviesCsv, 'utf8'), {
  columns: true,
  skip_empty_lines: true,
  relax_column_count: true,
});

const insert = db.prepare(`
  INSERT INTO movies (movie_id, imdb_id, title, description, release_date, budget, runtime, original_language, genres)
  VALUES (@movie_id, @imdb_id, @title, @description, @release_date, @budget, @runtime, @original_language, @genres)
`);

const insertMany = db.transaction((rows) => {
  for (const r of rows) insert.run(r);
});

const mainBatch = [];
for (const row of movieRows) {
  const movieId = Number(row.movieId);
  const imdbId = imdbByMovieId.get(movieId) || `tt${String(movieId).padStart(7, '0')}`;
  mainBatch.push({
    movie_id: movieId,
    imdb_id: imdbId,
    title: row.title,
    description: null,
    release_date: releaseDateFromTitle(row.title),
    budget: budgetFromRow(row),
    runtime: null,
    original_language: 'en',
    genres: row.genres || '',
  });
}
insertMany(mainBatch);

const ratingsDb = new Database(ratingsDbPath, { readonly: true });
const ratedIds = ratingsDb
  .prepare('SELECT DISTINCT movieId AS id FROM ratings')
  .all()
  .map((r) => r.id);
ratingsDb.close();

const existing = new Set(db.prepare('SELECT movie_id FROM movies').all().map((r) => r.movie_id));
const missing = ratedIds.filter((id) => !existing.has(id));

const placeholders = missing.map((movieId) => ({
  movie_id: movieId,
  imdb_id: `ttml${movieId}`,
  title: `Movie ${movieId}`,
  description: null,
  release_date: null,
  budget: null,
  runtime: null,
  original_language: null,
  genres: '(no genres listed)',
}));

if (placeholders.length) insertMany(placeholders);

db.close();
console.log(`Wrote ${mainBatch.length + placeholders.length} rows to ${outDb}`);
