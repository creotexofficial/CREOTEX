import crypto from 'crypto';

let ephemeralRuntimeSecret = null;

/**
 * Resolve JWT signing/verification secret securely.
 * Uses process.env.JWT_SECRET when configured (16+ chars).
 * If missing in environment, generates a cryptographically random 256-bit runtime key
 * instead of crashing startup or falling back to a predictable hardcoded string.
 */
export function getJwtSecret() {
  const envSecret = process.env.JWT_SECRET?.trim();

  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  if (!ephemeralRuntimeSecret) {
    ephemeralRuntimeSecret = crypto.randomBytes(32).toString('hex');
    console.warn(
      '[Security Warning] JWT_SECRET is missing or shorter than 16 characters. Using a cryptographically random runtime secret (set JWT_SECRET in Render Environment Variables to persist sessions across restarts).'
    );
  }

  return ephemeralRuntimeSecret;
}

export default getJwtSecret;

