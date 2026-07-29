import { Email } from '../../../../../shared/domain/email';
import { InvalidCredentialsError } from '../../../../../shared/domain/errors';
import { PasswordHasher } from '../../../../../shared/security/password-hasher';
import { UserRepository } from '../../../../users/application/ports/user.repository';
import { TokenService } from '../../ports/token.service';
import type { AuthenticateUserInput } from './authenticate-user.input';
import type { AuthenticateUserOutput } from './authenticate-user.output';

export class AuthenticateUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(input: AuthenticateUserInput): Promise<AuthenticateUserOutput> {
    const email = Email.create(input.email);
    const user = await this.users.findByEmail(email.value);
    const matches = user ? await this.hasher.compare(input.password, user.passwordHash) : false;
    if (!user || !matches) throw new InvalidCredentialsError();

    const token = await this.tokens.sign({ subject: user.id, role: user.role });
    return { ...token, tokenType: 'Bearer' };
  }
}
