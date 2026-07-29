import { ResourceNotFoundError } from '../../../../../shared/domain/errors';
import { UserRepository } from '../../ports/user.repository';

export class GetCurrentUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) throw new ResourceNotFoundError();

    return {
      id: user.id,
      name: user.name,
      email: user.email.value,
      birthDate: user.birthDate.toISOString().slice(0, 10),
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
