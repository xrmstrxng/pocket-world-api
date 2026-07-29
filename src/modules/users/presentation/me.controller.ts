import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../../auth/presentation/auth.guards';
import { GetCurrentUserUseCase } from '../application/use-cases/get-current-user/get-current-user.use-case';
import { UserRole } from '../domain/user';
import { UserResponseDto } from './user-response.dto';

@ApiTags('Me')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.USER, UserRole.ADMIN)
@Controller('api/v1/me')
export class MeController {
  constructor(private readonly getCurrentUser: GetCurrentUserUseCase) {}

  @Get()
  @ApiOperation({ summary: '[USER/ADMIN] Consultar o próprio perfil' })
  @ApiOkResponse({ type: UserResponseDto })
  get(@CurrentUser() user: AuthenticatedUser): Promise<UserResponseDto> {
    return this.getCurrentUser.execute(user.id);
  }
}
