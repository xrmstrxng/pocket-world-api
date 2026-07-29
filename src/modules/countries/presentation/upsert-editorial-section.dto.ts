import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

class EditorialSourceDto {
  @IsString()
  @MaxLength(200)
  label!: string;

  @IsString()
  @MaxLength(160)
  publisher!: string;

  @IsUrl({ require_protocol: true })
  @MaxLength(2048)
  url!: string;

  @IsDateString({ strict: true })
  accessedAt!: string;
}

export class UpsertEditorialSectionDto {
  @IsString()
  @MaxLength(160)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  summary?: string;

  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  paragraphs!: string[];

  @IsOptional()
  @IsObject()
  structuredContent?: Record<string, unknown>;

  @IsInt()
  @Min(0)
  position = 0;

  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => EditorialSourceDto)
  sources!: EditorialSourceDto[];
}
