import mongoose from 'mongoose';

export function getHealth(_request, response) {
  response.status(200).json({
    status: 'ok',
    service: 'votepulse-api',
    timestamp: new Date().toISOString(),
  });
}

export function getDatabaseHealth(_request, response) {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({
    status: connected ? 'connected' : 'disconnected',
    database: 'mongodb',
    readyState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
  });
}
