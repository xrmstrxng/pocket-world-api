import {
  BadRequestException,
  Body,
  Controller,
  Param,
  ParseEnumPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { EditorialSectionType } from '@prisma/client';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, Roles, RolesGuard } from '../../auth/presentation/auth.guards';
import { UserRole } from '../../users/domain/user';
import { UpsertEditorialSectionUseCase } from '../application/use-cases/upsert-editorial-section.use-case';
import { SynchronizeCountriesUseCase } from '../application/use-cases/synchronize-countries.use-case';
import { CountryLocale } from '../domain/country.types';
import { UpsertEditorialSectionDto } from './upsert-editorial-section.dto';

@ApiTags('Countries — Admin')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('api/v1/admin/countries')
export class AdminCountryEditorialController {
  constructor(
    private readonly upsertSection: UpsertEditorialSectionUseCase,
    private readonly synchronizeCountries: SynchronizeCountriesUseCase,
  ) {}

  @Post('sync')
  @ApiOperation({ summary: '[ADMIN] Sincronizar agora com a REST Countries' })
  synchronize() {
    return this.synchronizeCountries.execute();
  }

  @Put(':alpha2/editorial/:locale/:type')
  @ApiOperation({ summary: '[ADMIN] Criar ou atualizar uma seção editorial' })
  upsert(
    @Param('alpha2') alpha2: string,
    @Param('locale', new ParseEnumPipe(CountryLocale)) locale: CountryLocale,
    @Param('type', new ParseEnumPipe(EditorialSectionType)) type: EditorialSectionType,
    @Body() dto: UpsertEditorialSectionDto,
  ) {
    if (!/^[a-z]{2}$/i.test(alpha2)) throw new BadRequestException('Invalid alpha-2 code');
    return this.upsertSection.execute({
      alpha2,
      locale,
      type,
      title: dto.title,
      summary: dto.summary,
      paragraphs: dto.paragraphs,
      structuredContent: dto.structuredContent,
      position: dto.position,
      sources: dto.sources.map((source) => ({
        ...source,
        accessedAt: new Date(`${source.accessedAt}T00:00:00.000Z`),
      })),
    });
  }
}
