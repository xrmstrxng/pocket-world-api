import { InvalidPasswordError } from '../domain/errors';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,72}$/;
export const PASSWORD_POLICY_MESSAGE =
  'A senha deve ter de 8 a 72 caracteres, uma maiúscula, um número e um símbolo !@#$%^&*';

export function assertStrongPassword(password: string) {
  if (!PASSWORD_PATTERN.test(password)) throw new InvalidPasswordError();
}
