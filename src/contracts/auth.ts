export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/** A password the user chooses: long enough and typed the same twice. */
export const acceptablePassword = (password: unknown, repeat: unknown): password is string =>
  typeof password === 'string' && password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX && password === repeat;
