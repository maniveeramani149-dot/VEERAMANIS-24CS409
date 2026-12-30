// Centralize environment parsing so configuration errors are reported before listen().
function parsePort(value) {
  const port = Number(value ?? 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  return port;
}

function parseOrigin(value) {
  const origin = value ?? 'http://localhost:5173';
  try {
    const parsed = new URL(origin);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
    return parsed.origin;
  } catch {
    throw new Error('CORS_ORIGIN must be a valid http or https origin.');
  }
}

function parseJwtSecret(value) {
  if (typeof value !== 'string' || value.length < 32 || value.trim() !== value) {
    throw new Error('JWT_SECRET must be at least 32 characters long with no surrounding whitespace.');
  }
  return value;
}

function parseCookieSameSite(value, nodeEnv) {
  const sameSite = value ?? (nodeEnv === 'production' ? 'none' : 'lax');
  if (!['lax', 'strict', 'none'].includes(sameSite)) {
    throw new Error('COOKIE_SAME_SITE must be lax, strict, or none.');
  }
  return sameSite;
}

function parseJwtExpiry(value) {
  const expiry = value ?? '1h';
  if (!/^[1-9]\d*(s|m|h|d)$/.test(expiry)) {
    throw new Error('JWT_EXPIRES_IN must be a positive number followed by s, m, h, or d.');
  }
  const amount = Number.parseInt(expiry, 10);
  const unit = expiry.at(-1);
  const seconds = amount * ({ s: 1, m: 60, h: 3600, d: 86400 }[unit]);
  if (!Number.isSafeInteger(seconds) || seconds > 365 * 86400) {
    throw new Error('JWT_EXPIRES_IN must not exceed 365 days.');
  }
  return { value: expiry, seconds };
}

export function loadConfig(environment = process.env) {
  try {
    const nodeEnv = environment.NODE_ENV ?? 'development';
    const cookieSameSite = parseCookieSameSite(environment.COOKIE_SAME_SITE, nodeEnv);
    const jwtExpiry = parseJwtExpiry(environment.JWT_EXPIRES_IN);
    const cookieSecure = environment.COOKIE_SECURE === undefined
      ? nodeEnv === 'production' || cookieSameSite === 'none'
      : environment.COOKIE_SECURE === 'true';
    if (cookieSameSite === 'none' && !cookieSecure) {
      throw new Error('COOKIE_SECURE must be true when COOKIE_SAME_SITE is none.');
    }
    return Object.freeze({
      port: parsePort(environment.PORT),
      corsOrigin: parseOrigin(environment.CORS_ORIGIN ?? environment.CLIENT_URL),
      nodeEnv,
      mongoUri: environment.MONGODB_URI,
      jwtSecret: parseJwtSecret(environment.JWT_SECRET),
      jwtExpiresIn: jwtExpiry.value,
      jwtCookieMaxAgeMs: jwtExpiry.seconds * 1000,
      cookieSameSite,
      cookieSecure,
    });
  } catch (error) {
    throw new Error(`Invalid server configuration: ${error.message}`, { cause: error });
  }
}
