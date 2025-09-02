import { neon } from '@neondatabase/serverless';

export const sql = (() => {
  const url = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error('Missing NEON_DATABASE_URL (or DATABASE_URL)');
  return neon(url);
})();


