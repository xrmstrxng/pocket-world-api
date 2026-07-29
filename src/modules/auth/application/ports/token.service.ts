import type { UserRole } from '../../../users/domain/user';

export abstract class TokenService {
  abstract sign(input: {
    subject: string;
    role: UserRole;
  }): Promise<{ accessToken: string; expiresIn: number }>;
}
