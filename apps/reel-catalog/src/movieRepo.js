import { pageSize as defaultPageSize } from './config.js';

function splitGenres(genres) {
  if (!genres || genres === '(no genres listed)') return [];
  return genres.split('|').filter(Boolean);
}

function listRow(row) {
  return {
    imdb_id: row.imdb_id,
    title: row.title,
    genres: splitGenres(row.genres),
    release_date: row.release_date,
    budget: row.budget,
  };
}

export function normalizeImdbId(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (s.startsWith('tt')) return s;
  const digits = s.replace(/\D/g, '');
  if (!digits) return null;
  return `tt${digits.padStart(7, '0')}`;
}

export function createMovieRepo(moviesDb, ratingsDb) {
  const avgStmt = ratingsDb.prepare(
    'SELECT AVG(rating) AS avg_rating FROM ratings WHERE movieId = ?'
  );

  const companiesStmt = moviesDb.prepare(
    'SELECT name FROM production_companies WHERE movie_id = ? ORDER BY name'
  );

  function averageRating(movieId) {
    const row = avgStmt.get(movieId);
    if (row.avg_rating == null) return null;
    return Math.round(row.avg_rating * 100) / 100;
  }

  return {
    listMovies(page = 1) {
      const p = Math.max(1, Number(page) || 1);
      const offset = (p - 1) * defaultPageSize;
      const rows = moviesDb
        .prepare(
          `SELECT imdb_id, title, genres, release_date, budget
           FROM movies
           ORDER BY movie_id ASC
           LIMIT ? OFFSET ?`
        )
        .all(defaultPageSize, offset);
      const total = moviesDb.prepare('SELECT COUNT(*) AS c FROM movies').get().c;
      return {
        page: p,
        per_page: defaultPageSize,
        total,
        movies: rows.map(listRow),
      };
    },

    moviesByYear(year, page = 1, descending = false) {
      const p = Math.max(1, Number(page) || 1);
      const offset = (p - 1) * defaultPageSize;
      const dir = descending ? 'DESC' : 'ASC';
      const rows = moviesDb
        .prepare(
          `SELECT imdb_id, title, genres, release_date, budget
           FROM movies
           WHERE release_date IS NOT NULL AND strftime('%Y', release_date) = ?
           ORDER BY release_date ${dir}, title ${dir}
           LIMIT ? OFFSET ?`
        )
        .all(String(year), defaultPageSize, offset);
      const total = moviesDb
        .prepare(
          `SELECT COUNT(*) AS c FROM movies
           WHERE release_date IS NOT NULL AND strftime('%Y', release_date) = ?`
        )
        .get(String(year)).c;
      return {
        year: Number(year),
        page: p,
        per_page: defaultPageSize,
        total,
        movies: rows.map(listRow),
      };
    },

    moviesByGenre(genre, page = 1) {
      const p = Math.max(1, Number(page) || 1);
      const offset = (p - 1) * defaultPageSize;
      const g = String(genre || '').trim();
      const pattern = `%|${g}|%`;
      const patternStart = `${g}|%`;
      const patternEnd = `%|${g}`;
      const rows = moviesDb
        .prepare(
          `SELECT imdb_id, title, genres, release_date, budget
           FROM movies
           WHERE genres = ?
              OR genres LIKE ?
              OR genres LIKE ?
              OR genres LIKE ?
           ORDER BY movie_id
           LIMIT ? OFFSET ?`
        )
        .all(g, patternStart, patternEnd, pattern, defaultPageSize, offset);
      const total = moviesDb
        .prepare(
          `SELECT COUNT(*) AS c FROM movies
           WHERE genres = ?
              OR genres LIKE ?
              OR genres LIKE ?
              OR genres LIKE ?`
        )
        .get(g, patternStart, patternEnd, pattern).c;
      return {
        genre: g,
        page: p,
        per_page: defaultPageSize,
        total,
        movies: rows.map(listRow),
      };
    },

    movieByImdb(imdbRaw) {
      const imdb_id = normalizeImdbId(imdbRaw);
      if (!imdb_id) return null;
      const row = moviesDb
        .prepare(
          `SELECT movie_id, imdb_id, title, description, release_date, budget, runtime,
                  original_language, genres
           FROM movies WHERE imdb_id = ?`
        )
        .get(imdb_id);
      if (!row) return null;
      const companies = companiesStmt.all(row.movie_id).map((c) => c.name);
      return {
        imdb_id: row.imdb_id,
        title: row.title,
        description: row.description,
        release_date: row.release_date,
        budget: row.budget,
        runtime: row.runtime,
        average_rating: averageRating(row.movie_id),
        genres: splitGenres(row.genres),
        original_language: row.original_language,
        production_companies: companies,
      };
    },
  };
}
