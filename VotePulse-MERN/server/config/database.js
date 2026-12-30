import mongoose from 'mongoose';

const SERVER_SELECTION_TIMEOUT_MS = 10000;

export async function connectDatabase(uri) {
  if (!uri || uri.startsWith('MONGODB_URI=') || /<[^>]+>|YOUR_USERNAME|YOUR_PASSWORD|YOUR_CLUSTER/i.test(uri)) {
    const error = new Error('MONGODB_URI is missing or contains placeholder values.');
    error.code = 'INVALID_MONGODB_URI';
    throw error;
  }

  mongoose.connection.on('error', (error) => {
    console.error(`MongoDB connection event: ${classifyMongoError(error)}.`);
  });

  console.log(`MongoDB connection attempt started (server selection timeout: ${SERVER_SELECTION_TIMEOUT_MS} ms).`);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS });
    console.log('MongoDB connection succeeded.');
  } catch (error) {
    console.error(`MongoDB connection attempt failed (${error?.name ?? 'unknown'}${error?.code ? `, code ${String(error.code).slice(0, 40)}` : ''}): ${classifyMongoError(error)}.`);
    throw error;
  }
}

function classifyMongoError(error) {
  const name = error?.name ?? '';
  const code = String(error?.code ?? '');
  const message = String(error?.message ?? '');
  if (name === 'MongoParseError' || /Invalid scheme|URI malformed|invalid connection string/i.test(message)) return 'malformed MongoDB URI';
  if (/Authentication failed|bad auth|auth failed|code 18/i.test(message) || code === '18') return 'Atlas authentication failed; check the database user credentials';
  if (/ENOTFOUND|EAI_AGAIN|getaddrinfo|querySrv/i.test(message)) return 'Atlas DNS lookup failed; check the cluster hostname and DNS/network';
  if (/IP whitelist|not authorized|access list|network access/i.test(message)) return 'Atlas network access was denied; check the Atlas IP access list';
  if (/timed out|server selection/i.test(message) || name === 'MongooseServerSelectionError') return 'server selection timed out; check outbound network access and the Atlas IP access list';
  return 'connection failed; check Atlas database user, cluster hostname, and network access';
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
