# Running film-atlas (teammates / Windows)

## 1. Open the correct folder

After downloading from GitHub, you usually have:

`...\film-atlas-main\film-atlas\`

Use the **inner** `film-atlas` folder — the one that contains **`package.json`**, **`apps/`**, **`db/`**, and **`data/`**.

All commands below run from that folder.

## 2. Install dependencies

```bash
npm install
```

### Windows: `better-sqlite3` fails to compile

`better-sqlite3` is a native addon. On Windows you need build tools:

1. Install [Node.js LTS](https://nodejs.org/) (same major version as the team, e.g. 20.x).
2. Install **Visual Studio Build Tools** with the **“Desktop development with C++”** workload,  
   **or** full Visual Studio with that workload.  
   See: [node-gyp on Windows](https://github.com/nodejs/node-gyp#on-windows).
3. In an **ordinary** Command Prompt or PowerShell (run as user, not necessarily admin):

   ```bat
   cd path\to\film-atlas
   npm install
   ```

If `npm install` still errors, paste the **first** `gyp` / `MSBuild` / `error` block (not only the final `npm ERR!` lines).

### `Cannot find module ... build-movies-db.js`

That file must exist at `apps\reel-catalog\scripts\build-movies-db.js`. If it is missing, the archive or copy is incomplete — **re-clone** from GitHub or unzip the full repo again. From the repo root, `npm run build-db` runs `scripts/run-build-db.mjs`, which checks for that file and prints a clear error if it is gone.

## 3. Create `movies.sqlite` (required)

`db/movies.sqlite` is **not** stored in git (it is generated).

From the monorepo root you can either:

**A)** Run **`npm start`** — if `movies.sqlite` is missing, the repo runs **`npm run build-db`** for you first (needs `data/` CSVs and `db/ratings.db`).

**B)** Build only:

```bash
npm run build-db
```

You need:

- `data/movie-lens-sample/movies.csv`
- `data/movie-lens-sample/links.csv`
- `db/ratings.db`

## 4. Start the API

```bash
npm start
```

If the port is busy, set another one:

```bat
set PORT=3060
npm start
```

PowerShell:

```powershell
$env:PORT=3060; npm start
```

## 5. Optional: `.env`

Copy `.env.example` to `.env` in the monorepo root if you want to override `PORT` or database paths.

## Still failing?

Run from `film-atlas` root and capture the **full** output (not only npm’s last 5 lines):

```bash
npm start
```

The app now prints a clear message if a database file is missing. For native build issues, the important lines are from **`npm install`**, not `npm start`.
