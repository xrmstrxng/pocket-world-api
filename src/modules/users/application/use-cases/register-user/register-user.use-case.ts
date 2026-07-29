import { randomUUID } from 'node:crypto';
import { Email } from '../../../../../shared/domain/email';
import { UserEmailAlreadyExistsError } from '../../../../../shared/domain/errors';
import { PasswordHasher } from '../../../../../shared/security/password-hasher';
import { assertStrongPassword } from '../../../../../shared/security/password-policy';
import { User } from '../../../domain/user';
import { UserRepository } from '../../ports/user.repository';
import type { RegisterUserInput } from './register-user.input';
import type { RegisterUserOutput } from './register-user.output';

export class RegisterUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
    assertStrongPassword(input.password);
    const email = Email.create(input.email);
    if (await this.users.findByEmail(email.value)) throw new UserEmailAlreadyExistsError();

    const user = User.create({
      id: randomUUID(),
      name: input.name,
      email,
      birthDate: new Date(`${input.birthDate}T00:00:00.000Z`),
      passwordHash: await this.hasher.hash(input.password),
    });
    return toOutput(await this.users.create(user));
  }
}

function toOutput(user: User): RegisterUserOutput {
  return {
    id: user.id,
    name: user.name,
    email: user.email.value,
    birthDate: user.birthDate.toISOString().slice(0, 10),
    createdAt: user.createdAt.toISOString(),
  };
}
