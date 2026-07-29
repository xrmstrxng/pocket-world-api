import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../src/modules/auth/presentation/auth.guards';
import { UserRole } from '../src/modules/users/domain/user';

describe('RolesGuard', () => {
  const contextFor = (role: UserRole) =>
    ({
      getHandler: () => RolesGuard,
      getClass: () => RolesGuard,
      switchToHttp: () => ({
        getRequest: () => ({ user: { id: 'user-1', role } }),
      }),
    }) as unknown as ExecutionContext;

  it('permite a role exigida', () => {
    const reflector = {
      getAllAndOverride: () => [UserRole.ADMIN],
    } as unknown as Reflector;

    expect(new RolesGuard(reflector).canActivate(contextFor(UserRole.ADMIN))).toBe(true);
  });

  it('rejeita uma role insuficiente', () => {
    const reflector = {
      getAllAndOverride: () => [UserRole.ADMIN],
    } as unknown as Reflector;

    expect(() => new RolesGuard(reflector).canActivate(contextFor(UserRole.USER))).toThrow(
      ForbiddenException,
    );
  });
});
