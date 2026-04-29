import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function monorepoRoot() {
  if (process.env.FILM_ATLAS_ROOT) {
    return path.resolve(process.env.FILM_ATLAS_ROOT);
  }
  let dir = path.resolve(__dirname, '..');
  for (let i = 0; i < 10; i++) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const { name } = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        if (name === 'film-atlas') return dir;
      } catch {
        /* ignore */
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.resolve(__dirname, '..', '..', '..');
}

function resolveFromRoot(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (path.isAbsolute(s)) return path.resolve(s);
  return path.resolve(monorepoRoot(), s);
}

export function sqliteDataDir() {
  const fromEnv = resolveFromRoot(process.env.SQLITE_DATA_DIR);
  if (fromEnv) return fromEnv;
  return path.join(monorepoRoot(), 'db');
}

export function seedCsvDir() {
  const fromEnv = resolveFromRoot(process.env.MOVIELENS_CSV_DIR);
  if (fromEnv) return fromEnv;
  return path.join(monorepoRoot(), 'data', 'movie-lens-sample');
}
