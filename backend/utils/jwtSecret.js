import crypto from 'crypto';

let ephemeralDevSecret = null;

/**
 * Resolve JWT signing/verification secret securely.
 * Never falls back to a hardcoded static string.
 */
export function getJwtSecret() {
  const envSecret = process.env.JWT_SECRET?.trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  if (isProd) {
    throw new Error(
      'FATAL SECURITY ERROR: JWT_SECRET environment variable must be set (minimum 16 characters) in production.'
    );
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
    console.warn(
      '[Security Warning] JWT_SECRET is missing or too short in development. Using an ephemeral runtime secret.'
    );
  }

  return ephemeralDevSecret;
}

export default getJwtSecret;

