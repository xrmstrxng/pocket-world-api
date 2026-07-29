import { IsIn, IsOptional } from 'class-validator';

export class CountryQueryDto {
  @IsOptional()
  @IsIn(['pt-BR', 'en'])
  locale: 'pt-BR' | 'en' = 'pt-BR';
}
