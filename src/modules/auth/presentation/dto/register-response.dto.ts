import { ApiProperty } from '@nestjs/swagger';

export class RegisterResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiProperty({ format: 'date' }) birthDate!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
