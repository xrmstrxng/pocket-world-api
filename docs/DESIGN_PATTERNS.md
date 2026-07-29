# Padrões de projeto

Este documento registra somente padrões utilizados pelo Pocket World API. A intenção é
explicar por que cada padrão existe, quais componentes participam e quais limites devem
ser preservados.

## Visão geral

```mermaid
flowchart LR
    HTTP[HTTP]
    CONTROLLER[Controller]
    USECASE[Use Case]
    PORT[Porta]
    ADAPTER[Adapter]
    DOMAIN[Domínio]
    DATABASE[(PostgreSQL)]
    EXTERNAL[REST Countries]

    HTTP --> CONTROLLER --> USECASE
    USECASE --> DOMAIN
    USECASE --> PORT
    PORT -. implementada por .-> ADAPTER
    ADAPTER --> DATABASE
    ADAPTER --> EXTERNAL
```

## 1. Monólito modular

### Intenção

Separar responsabilidades de negócio sem introduzir custo operacional de
microsserviços.

### Aplicação

- `AuthModule`: login, JWT, identidade autenticada e autorização por roles;
- `UsersModule`: cadastro, perfil e persistência de usuários;
- `CountriesModule`: catálogo, conteúdo editorial e sincronização;
- componentes compartilhados: banco, erros, segurança e apresentação transversal.

Os módulos são implantados juntos e compartilham o mesmo PostgreSQL, mas cada um possui
suas próprias camadas.

## 2. Clean Architecture

As dependências apontam para dentro:

```text
presentation → application → domain
infrastructure ──implementa portas──> application/domain
```

- domínio não importa NestJS, Prisma, Zod ou contratos HTTP;
- aplicação não conhece DTOs, decorators ou modelos Prisma;
- controllers chamam casos de uso;
- infraestrutura implementa portas e traduz tecnologias externas.

## 3. Use Case

Cada operação de aplicação possui um ponto de entrada explícito:

- `RegisterUserUseCase`;
- `AuthenticateUserUseCase`;
- `GetCurrentUserUseCase`;
- `ListCountriesUseCase`;
- `GetCountryUseCase`;
- `UpsertEditorialSectionUseCase`;
- `SynchronizeCountriesUseCase`.

Cron e endpoint manual usam o mesmo `SynchronizeCountriesUseCase`, impedindo que regras
de sincronização sejam duplicadas.

## 4. Repository

### Intenção

Ocultar Prisma e disponibilizar operações orientadas ao módulo.

### Aplicação

- `UserRepository` é implementado por `PrismaUserRepository`;
- `CountryRepository` é implementado por `PrismaCountryRepository`.

Os repositories convertem modelos persistidos em estruturas internas e concentram
queries e transações. Casos de uso e controllers não acessam `PrismaService`.

Não existe `GenericRepository<T>` porque usuários, catálogo e conteúdo editorial têm
operações e invariantes diferentes.

## 5. Gateway e Adapter

### Intenção

Isolar a aplicação de um fornecedor externo.

### Aplicação

`CountrySourceGateway` é a porta da aplicação. `RestCountriesGateway` é o adapter que:

- autentica na REST Countries;
- pagina a listagem;
- limita os campos da resposta;
- aplica timeout e retry;
- valida o JSON com Zod;
- usa o mapper para retornar `CountrySnapshot`.

```mermaid
flowchart LR
    WORKER[CountrySyncWorker]
    PORT[CountrySourceGateway]
    ADAPTER[RestCountriesGateway]
    ZOD[Schema Zod]
    MAPPER[RestCountriesMapper]
    API[REST Countries]

    WORKER --> PORT
    PORT -. implementada por .-> ADAPTER
    ADAPTER --> API
    ADAPTER --> ZOD
    ADAPTER --> MAPPER
```

Zod pertence ao adapter. Ele não aparece no contrato do gateway, no worker ou no
domínio.

## 6. Mapper

### Intenção

Converter representações sem permitir vazamento entre camadas.

### Aplicação

- `UserPrismaMapper`: converte o model Prisma em `User`;
- `RestCountriesMapper`: converte o payload externo validado em `CountrySnapshot`.

O mapper externo não persiste dados e não executa HTTP.

## 7. Adapter de segurança

`PasswordHasher` é a porta compartilhada e `BcryptPasswordHasher` adapta bcrypt.
`TokenService` é a porta de autenticação e `JwtTokenService` adapta o JWT do NestJS.

Casos de uso não chamam bcrypt ou `JwtService` diretamente.

## 8. Guard e Decorator

Autenticação e autorização são aplicadas antes do controller:

- `JwtAuthGuard`: exige e valida o bearer token;
- `RolesGuard`: compara a role autenticada com as roles declaradas;
- `@Roles(...)`: declara acesso permitido;
- `@CurrentUser()`: entrega somente `id` e `role`.

Cadastro público sempre cria `USER`. Rotas administrativas exigem `ADMIN`.

## 9. Global Exception Filter

Erros esperados estendem `CodedError`. `GlobalExceptionFilter` traduz esses erros para
status e envelope HTTP em um único ponto.

Casos de uso não lançam `HttpException`, e controllers não repetem `try/catch`.

## 10. Worker

`CountrySyncWorker` coordena:

1. obtenção do advisory lock;
2. criação do registro de execução;
3. leitura pelo gateway;
4. validação global do snapshot;
5. cálculo de hashes;
6. persistência transacional;
7. atualização do histórico;
8. liberação do lock.

Falhas externas ou de validação não substituem o último snapshot válido.

## 11. Scheduler

`CountrySyncScheduler` é um adapter de entrada temporal. Ele dispara
`SynchronizeCountriesUseCase` diariamente às 03:00 em `America/Sao_Paulo`.

`AdminCountryEditorialController` oferece uma segunda entrada para o mesmo caso de uso.
O advisory lock garante exclusão mútua entre cron, endpoint manual e múltiplas
instâncias.

## 12. Snapshot

Dados externos são persistidos como snapshot normalizado:

- `Country`: identidade estável;
- `CountryExternalData`: dados pertencentes à fonte externa;
- `CountryTranslation`: nomes localizados.

Um hash identifica alterações reais. Países ausentes em uma única resposta não são
apagados automaticamente.

## 13. Conteúdo editorial separado

O conteúdo manual usa:

- `CountryEditorialSection`;
- `CountryEditorialSource`;
- `EditorialSectionType`;
- `structuredContent` para estruturas específicas.

Essa separação impede que o cron sobrescreva história, cultura, curiosidades ou fontes.

## Padrões deliberadamente não utilizados

- microsserviços: não existe necessidade de deploy independente;
- CQRS e event bus: complexidade sem consumidor atual;
- repository genérico: esconderia operações próprias dos módulos;
- Active Record: misturaria domínio e persistência;
- Redis: ainda não existe gargalo medido;
- refresh tokens: fora do escopo atual;
- cron externo: o scheduler atual é interno, protegido por lock.
