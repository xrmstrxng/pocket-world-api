export abstract class PasswordHasher {
  abstract hash(plainText: string): Promise<string>;
  abstract compare(plainText: string, hashedValue: string): Promise<boolean>;
}
