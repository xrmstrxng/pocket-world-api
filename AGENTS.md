# Manual operacional do Pocket World API

Este arquivo contém regras práticas para alterações no repositório. A visão estrutural
está em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), os padrões em
[docs/DESIGN_PATTERNS.md](docs/DESIGN_PATTERNS.md) e as decisões vigentes em
[docs/DECISIONS.md](docs/DECISIONS.md).

Antes de editar, confirme o comportamento no código. Documentação desatualizada não
autoriza alterar endpoint, schema, migration ou regra de negócio sem validar o estado
real.

## Princípios obrigatórios

### Clean Architecture

```text
presentation → application → domain
infrastructure ──implementa portas──> application/domain
```

É proibido:

- domínio importar NestJS, Prisma, Zod, Swagger ou `class-validator`;
- aplicação importar DTO HTTP, Prisma ou lançar `HttpException`;
- controller acessar `PrismaService`, abrir transação ou executar regra de negócio;
- repository retornar model Prisma para controller;
- worker conhecer o payload bruto da REST Countries;
- adapter externo expor tipos Zod para a aplicação.

### KISS e YAGNI

- prefira código explícito;
- não crie microsserviço, event bus, CQRS ou repository genérico;
- não introduza Redis sem gargalo medido;
- não antecipe estruturas de jogos;
- crie uma abstração somente quando houver consumidor ou variação concreta.

## Limites dos módulos

### `AuthModule`

É responsável por login, JWT, guards, decorators e autorização por role. O cadastro
público delega para `RegisterUserUseCase`.

Não persiste usuário diretamente e não conhece Prisma.

### `UsersModule`

É responsável por usuário, cadastro, perfil, normalização de e-mail e repository.

Não assina JWT e não aceita role no cadastro público.

### `CountriesModule`

É responsável pelo catálogo, traduções, conteúdo editorial, fontes e sincronização.

Dados externos e conteúdo editorial têm donos diferentes. Nenhum fluxo de sincronização
pode apagar ou sobrescrever seções editoriais.

## Portas e adapters

- `UserRepository` → `PrismaUserRepository`;
- `CountryRepository` → `PrismaCountryRepository`;
- `CountrySourceGateway` → `RestCountriesGateway`;
- `CountrySyncExecutor` → `NestCountrySyncExecutor`;
- `PasswordHasher` → `BcryptPasswordHasher`;
- `TokenService` → `JwtTokenService`.

Casos de uso dependem das portas. Bindings concretos pertencem aos módulos NestJS.

## REST Countries

`RestCountriesGateway` é o único componente que conhece:

- URL e API key externas;
- HTTP, paginação, timeout e retry;
- schema Zod do payload;
- mapper do modelo externo.

`CountrySyncWorker` recebe `CountrySnapshot`, nunca `RestCountry`.

Não registre API key, header Authorization ou payload externo completo.

## Sincronização

- agenda: todos os dias às 03:00 em `America/Sao_Paulo`;
- entrada automática: `CountrySyncScheduler`;
- entrada manual autenticada: `POST /api/v1/admin/countries/sync`;
- entrada operacional: `pnpm countries:sync`;
- concorrência: advisory lock PostgreSQL;
- persistência: transação após validação completa;
- falha: registrar `CountrySyncRun` e preservar snapshot anterior;
- ausência isolada de país: nunca apagar automaticamente.

Cron e endpoint devem continuar usando `SynchronizeCountriesUseCase`.

## Segurança

- nunca registre senha, hash, JWT, API key ou Authorization;
- cadastro público sempre cria `USER`;
- endpoints administrativos exigem `JwtAuthGuard`, `RolesGuard` e `@Roles(ADMIN)`;
- respostas nunca expõem `passwordHash`;
- campos HTTP desconhecidos continuam rejeitados pelo `ValidationPipe`;
- segredos pertencem ao ambiente e não são versionados.

## Prisma e migrations

- models Prisma ficam na infraestrutura;
- alterações de schema exigem migration correspondente;
- migrations existentes não devem ser reescritas depois de aplicadas em ambientes
  compartilhados;
- relações e índices devem refletir invariantes reais;
- conteúdo editorial e snapshot externo permanecem em tabelas separadas.

## Erros

Erros esperados estendem `CodedError`. `GlobalExceptionFilter` é o tradutor central para
HTTP. Não espalhe `try/catch` por controllers nem use `HttpException` em casos de uso.

## Documentação

Atualize:

- README quando mudar setup, comando, variável ou endpoint;
- Swagger quando mudar contrato HTTP;
- `docs/ARCHITECTURE.md` quando mudar camada, fluxo ou responsabilidade;
- `docs/DESIGN_PATTERNS.md` quando introduzir ou remover padrão;
- `docs/DECISIONS.md` quando consolidar uma decisão.

## Qualidade

Antes de concluir, execute:

```bash
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm lint
```

Também valide o schema Prisma e `git diff --check` quando aplicável. Não desative testes,
reduza gates ou ignore falhas para concluir uma mudança.

## Docker e deployment

- preserve o build multi-stage;
- `docker-entrypoint.sh` deve aplicar migrations antes do start;
- seed automática continua condicionada a `RUN_DATABASE_SEED`;
- nunca incorpore `.env` ou secrets na imagem;
- API deve aguardar PostgreSQL saudável no Compose;
- alterações de porta, variável, migration ou bootstrap exigem atualização do README;
- valide `docker compose config` e `docker build` após mudanças de container.
