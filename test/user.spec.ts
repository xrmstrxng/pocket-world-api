import { Email } from '../src/shared/domain/email';
import { InvalidUserError } from '../src/shared/domain/errors';
import { User, UserRole } from '../src/modules/users/domain/user';

describe('User', () => {
  it('normaliza os dados válidos da conta', () => {
    const user = User.create({
      id: 'user-1',
      name: '  Ana Silva  ',
      email: Email.create('ANA@EXAMPLE.COM'),
      birthDate: new Date('1998-05-21T00:00:00.000Z'),
      passwordHash: 'hash',
    });

    expect(user.name).toBe('Ana Silva');
    expect(user.email.value).toBe('ana@example.com');
    expect(user.role).toBe(UserRole.USER);
  });

  it('rejeita data de nascimento futura', () => {
    expect(() =>
      User.create({
        id: 'user-1',
        name: 'Ana Silva',
        email: Email.create('ana@example.com'),
        birthDate: new Date('2999-01-01T00:00:00.000Z'),
        passwordHash: 'hash',
      }),
    ).toThrow(InvalidUserError);
  });
});
