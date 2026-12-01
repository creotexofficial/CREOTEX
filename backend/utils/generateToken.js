import jwt from 'jsonwebtoken';
import { getJwtSecret } from './jwtSecret.js';

/**
 * Generate a signed JWT token for a user
 * @param {string} id - User MongoDB ID
 * @param {string} role - User Role (super_admin, admin, staff, customer)
 * @returns {string} Signed JWT Token
 */
export const generateToken = (id, role = 'customer') => {
  // Super Admin & Admin sessions strictly expire in 1 hour (1h)
  const isPrivileged = role === 'super_admin' || role === 'admin';
  const expiresIn = isPrivileged ? '1h' : (process.env.JWT_EXPIRES_IN || '30d');

  return jwt.sign(
    { id, role },
    getJwtSecret(),
    {
      expiresIn
    }
  );
};

export default generateToken;
