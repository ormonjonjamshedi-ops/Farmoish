import { randomInt } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

// No letters and digits that look alike: the password is retyped from an SMS.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const generatePassword = () => Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

// argon2id with the library's defaults.
export const hashPassword = (password: string) => hash(password);

const dummy = hash('no account has this password');
/** Takes the same work whether or not there is an account to compare with. */
export async function passwordMatches(stored: string | null | undefined, password: string) {
  const same = await verify(stored ?? (await dummy), password);
  return Boolean(stored) && same;
}
