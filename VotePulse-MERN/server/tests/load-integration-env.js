import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// The integration runner must use only server/.env.test. Discard an inherited
// test URI so the file is the sole source and never consult server/.env.
delete process.env.MONGODB_TEST_URI;
dotenv.config({
  path: fileURLToPath(new URL('../.env.test', import.meta.url)),
  override: true,
  quiet: true,
});
