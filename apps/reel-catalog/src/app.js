import express from 'express';
import { openMoviesDb, openRatingsDb } from './db.js';
import { createMovieRepo } from './movieRepo.js';
import { movieRouter } from './routes/movies.js';

export function createApp() {
  const moviesDb = openMoviesDb();
  const ratingsDb = openRatingsDb();
  const repo = createMovieRepo(moviesDb, ratingsDb);

  const app = express();
  app.disable('x-powered-by');

  app.get('/', (_req, res) => {
    res.json({
      message: 'hello',
      service: 'reel-catalog',
      docs: 'Movie API — try these paths',
      endpoints: {
        health: 'GET /health',
        listMovies: 'GET /movies?page=1',
        movieDetail: 'GET /movies/:imdbId',
        movieWithBudgetDemo: 'GET /movies/tt0999999',
        byYear: 'GET /movies/by-year/:year?page=1&order=desc',
        byGenre: 'GET /movies/by-genre/:genre?page=1',
      },
    });
  });

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/movies', movieRouter(repo));

  app.use((req, res) => {
    res.status(404).json({
      error: 'not_found',
      kind: 'route',
      path: req.path,
      hint: 'Movie APIs live under /movies — open GET / for examples.',
    });
  });

  return app;
}
