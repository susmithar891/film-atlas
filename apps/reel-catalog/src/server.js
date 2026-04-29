import http from 'http';
import { createApp } from './app.js';
import { port as preferredPort, moviesDbPath } from './config.js';

console.log(`reel-catalog movies DB: ${moviesDbPath}`);
console.log('(after npm run build-db, restart this process so it reloads SQLite.)');

const app = createApp();
const maxAttempts = 25;

function listenFrom(p, attemptsLeft) {
  if (attemptsLeft <= 0) {
    console.error(
      `No free port after ${maxAttempts} tries (starting at ${preferredPort}). Free a port or set PORT.`
    );
    process.exit(1);
  }

  const server = http.createServer(app);

  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      server.close(() => listenFrom(p + 1, attemptsLeft - 1));
      return;
    }
    throw err;
  });

  server.listen(p, () => {
    if (p !== preferredPort) {
      console.warn(`Port ${preferredPort} was busy; bound to ${p} instead.`);
    }
    console.log(`reel-catalog listening on http://localhost:${p}`);
  });
}

listenFrom(preferredPort, maxAttempts);
