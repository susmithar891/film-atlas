import path from 'path';
import './loadEnv.js';
import { monorepoRoot, sqliteDataDir } from './paths.js';

function dbFilePath(envKey, defaultFilename) {
  const raw = process.env[envKey];
  if (raw && String(raw).trim()) {
    const s = String(raw).trim();
    if (path.isAbsolute(s)) return path.resolve(s);
    return path.resolve(monorepoRoot(), s);
  }
  return path.join(sqliteDataDir(), defaultFilename);
}

export const port = Number(process.env.PORT) || 3000;

export const moviesDbPath = dbFilePath('MOVIES_DATABASE_PATH', 'movies.sqlite');

export const ratingsDbPath = dbFilePath('RATINGS_DATABASE_PATH', 'ratings.db');

export const pageSize = 50;
