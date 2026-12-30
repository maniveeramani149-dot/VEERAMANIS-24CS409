import dotenv from 'dotenv';
import { createServer } from 'node:http';
import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { attachSocketServer } from './realtime/socketServer.js';

dotenv.config({ path: new URL('./.env', import.meta.url), quiet: true });

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

let server;
let io;
let shuttingDown = false;
let startupTask;

async function start() {
  const app = createApp(config);
  server = createServer(app);
  io = attachSocketServer(server, config);
  app.set('io', io);
  server.listen(config.port, '127.0.0.1', () => {
    console.log(`VotePulse API listening at http://127.0.0.1:${config.port}`);
  });

  startupTask = connectDatabase(config.mongoUri);
  try {
    await startupTask;
  } catch (error) {
    const reason = safeDatabaseError(error);
    console.error(`MongoDB connection failed: ${reason}`);
    console.error('The API health endpoint remains available; correct server/.env and restart to enable database features.');
  }
}

function safeDatabaseError(error) {
  if (error?.code === 'INVALID_MONGODB_URI') return 'MONGODB_URI is missing or contains placeholder values.';
  return 'See the sanitized MongoDB connection diagnostic above.';
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}; shutting down.`);
  try {
    if (startupTask) await startupTask.catch(() => {});
    if (io) await new Promise((resolve) => io.close(resolve));
    else if (server) await new Promise((resolve) => server.close(() => resolve()));
    if (process.exitCode !== 1) await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    console.error('Graceful shutdown failed.');
    process.exitCode = 1;
    process.exit(1);
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => void shutdown(signal));
}

void start().catch(() => {
  console.error('Server startup failed.');
  process.exitCode = 1;
});
