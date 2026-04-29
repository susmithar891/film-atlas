import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildScript = path.join(root, 'apps', 'reel-catalog', 'scripts', 'build-movies-db.js');

if (!fs.existsSync(buildScript)) {
  console.error('Expected build script at:');
  console.error(' ', buildScript);
  console.error('That file is missing. Use a full git clone or re-download the repo (not a partial copy).');
  process.exit(1);
}

const result = spawnSync(process.execPath, [buildScript], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

process.exit(result.status === 0 ? 0 : result.status ?? 1);
