import bcrypt from 'bcryptjs';

export const BCRYPT_ROUNDS = 12;
export const DUMMY_PASSWORD_HASH = '$2b$12$kN/t8ubwKQknUsmbsT4pM.olZ6wx1fPAfk.deMr0rgRyZreAoDaBC';

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}
