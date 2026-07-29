import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../domain/user';

export class UserResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiProperty({ format: 'date' }) birthDate!: string;
  @ApiProperty({ enum: UserRole }) role!: UserRole;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
