import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const moviesSqlite = path.join(root, 'db', 'movies.sqlite');
const ratingsDb = path.join(root, 'db', 'ratings.db');

if (fs.existsSync(moviesSqlite)) {
  process.exit(0);
}

if (!fs.existsSync(ratingsDb)) {
  console.error(`Missing ${ratingsDb}`);
  console.error('Add ratings.db under db/ (from the assignment), then run: npm run build-db');
  process.exit(1);
}

const moviesCsv = path.join(root, 'data', 'movie-lens-sample', 'movies.csv');
if (!fs.existsSync(moviesCsv)) {
  console.error(`Missing seed CSV: ${moviesCsv}`);
  console.error('Clone the full repo (data/movie-lens-sample).');
  process.exit(1);
}

console.log('db/movies.sqlite not found; running build-db…');

const runner = path.join(root, 'scripts', 'run-build-db.mjs');
const result = spawnSync(process.execPath, [runner], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

process.exit(result.status === 0 ? 0 : result.status ?? 1);
