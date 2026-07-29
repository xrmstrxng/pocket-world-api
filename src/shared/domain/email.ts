import { InvalidEmailError } from './errors';

export class Email {
  private constructor(readonly value: string) {}

  static create(input: string): Email {
    const value = input.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new InvalidEmailError();
    return new Email(value);
  }
}
