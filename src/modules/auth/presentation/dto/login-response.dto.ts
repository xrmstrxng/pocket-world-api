import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseDto {
  @ApiProperty() accessToken!: string;
  @ApiProperty({ example: 'Bearer' }) tokenType!: 'Bearer';
  @ApiProperty({ example: 3600 }) expiresIn!: number;
}
