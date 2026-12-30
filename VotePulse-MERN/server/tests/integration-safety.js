export const REQUIRED_TEST_DATABASE_NAME = 'votepulse_test';

export function assertTestDatabaseUri(uri) {
  if (typeof uri !== 'string' || !uri) {
    throw new Error('MONGODB_TEST_URI is required; integration tests never fall back to MONGODB_URI.');
  }

  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error('MONGODB_TEST_URI must be a valid MongoDB URI targeting the dedicated test database.');
  }
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) || databaseName !== REQUIRED_TEST_DATABASE_NAME) {
    throw new Error('Refusing integration test database access or cleanup: database name must be exactly votepulse_test.');
  }
  return parsed;
}
