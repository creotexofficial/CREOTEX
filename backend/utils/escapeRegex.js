/**
 * Escape RegExp metacharacters in untrusted search strings to prevent ReDoS attacks.
 */
export function escapeRegex(value) {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default escapeRegex;

