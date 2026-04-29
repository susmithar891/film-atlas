import { Router } from 'express';
import { normalizeImdbId } from '../movieRepo.js';

export function movieRouter(repo) {
  const r = Router();

  r.get('/', (req, res) => {
    try {
      const data = repo.listMovies(req.query.page);
      res.json(data);
    } catch (e) {
      res.status(500).json({ error: 'server_error' });
    }
  });

  r.get('/by-year/:year', (req, res) => {
    try {
      const year = req.params.year;
      if (!/^\d{4}$/.test(year)) {
        res.status(400).json({ error: 'invalid_year' });
        return;
      }
      const descending =
        String(req.query.order || '').toLowerCase() === 'desc' ||
        String(req.query.sort || '').toLowerCase() === 'desc';
      const data = repo.moviesByYear(year, req.query.page, descending);
      res.json(data);
    } catch (e) {
      res.status(500).json({ error: 'server_error' });
    }
  });

  r.get('/by-genre/:genre', (req, res) => {
    try {
      const genre = decodeURIComponent(req.params.genre);
      if (!genre) {
        res.status(400).json({ error: 'invalid_genre' });
        return;
      }
      const data = repo.moviesByGenre(genre, req.query.page);
      res.json(data);
    } catch (e) {
      res.status(500).json({ error: 'server_error' });
    }
  });

  r.get('/:imdbId', (req, res) => {
    try {
      const detail = repo.movieByImdb(req.params.imdbId);
      if (!detail) {
        const attempted = normalizeImdbId(req.params.imdbId);
        res.status(404).json({
          error: 'not_found',
          kind: 'movie',
          imdb_id: attempted,
          hint:
            attempted === 'tt9999999'
              ? 'Did you mean tt0999999 (leading zero)?'
              : 'Use GET /movies/:imdbId — e.g. /movies/tt0999999 for the CSV budget demo row.',
        });
        return;
      }
      res.json(detail);
    } catch (e) {
      res.status(500).json({ error: 'server_error' });
    }
  });

  return r;
}
