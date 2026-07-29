import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetCountryUseCase } from '../application/use-cases/get-country.use-case';
import { ListCountriesUseCase } from '../application/use-cases/list-countries.use-case';
import { CountryQueryDto } from './country-query.dto';

@ApiTags('Countries')
@Controller('api/v1/countries')
export class CountriesController {
  constructor(
    private readonly listCountries: ListCountriesUseCase,
    private readonly getCountry: GetCountryUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar o catálogo de países' })
  list(@Query() query: CountryQueryDto) {
    return this.listCountries.execute(query.locale);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Consultar dados e conteúdo editorial de um país' })
  get(@Param('slug') slug: string, @Query() query: CountryQueryDto) {
    return this.getCountry.execute(slug, query.locale);
  }
}
