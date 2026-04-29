import fs from 'fs';
import Database from 'better-sqlite3';
import { moviesDbPath, ratingsDbPath } from './config.js';

function assertDbFile(label, filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `${label} not found:\n  ${filePath}\n` +
        `From the monorepo root (folder with apps/ and package.json), run:\n` +
        `  npm start\n` +
        `(that auto-runs build-db if needed), or manually:\n` +
        `  npm run build-db\n` +
        `Do not run npm start only inside apps/reel-catalog — use the repo root.`
    );
  }
}

export function openMoviesDb() {
  assertDbFile('Movies database (movies.sqlite)', moviesDbPath);
  return new Database(moviesDbPath, { readonly: true, fileMustExist: true });
}

export function openRatingsDb() {
  assertDbFile('Ratings database (ratings.db)', ratingsDbPath);
  return new Database(ratingsDbPath, { readonly: true, fileMustExist: true });
}
