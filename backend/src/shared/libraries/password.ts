/**
 * password.ts — Password hashing (Argon2id).
 *
 * Argon2id is the preferred algorithm per the auth spec. Verification never
 * throws — a malformed or non-matching hash simply returns false.
 */
import argon2 from 'argon2';

export function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}
