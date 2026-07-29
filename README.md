# Pocket World API

Backend do Pocket World para autenticação, perfis, catálogo de países e conteúdo
editorial localizado. A aplicação utiliza NestJS, TypeScript estrito, PostgreSQL,
Prisma, JWT e Swagger.

## Funcionalidades atuais

- cadastro público de usuários;
- login stateless com JWT;
- autorização pelas roles `USER` e `ADMIN`;
- consulta do próprio perfil;
- catálogo de países em `pt-BR` e `en`;
- dados estruturados sincronizados da REST Countries;
- conteúdo editorial manual separado do snapshot externo;
- fontes editoriais por seção;
- sincronização automática diária;
- sincronização manual exclusiva para administradores;
- histórico de execuções e falhas da sincronização;
- documentação HTTP com Swagger.

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Padrões de projeto](docs/DESIGN_PATTERNS.md)
- [Decisões vigentes](docs/DECISIONS.md)
- [Manual operacional para agentes e contribuições](AGENTS.md)

## Tecnologias

- Node.js;
- pnpm;
- NestJS;
- PostgreSQL;
- Prisma;
- JWT e Passport;
- bcrypt;
- Zod apenas na validação da API externa;
- class-validator nos DTOs HTTP;
- Jest;
- Swagger/OpenAPI.

## Arquitetura resumida

O projeto é um monólito modular organizado com Clean Architecture:

```text
presentation → application → domain
infrastructure ──implementa portas──> application/domain
```

Módulos atuais:

```text
AuthModule       login, JWT, guards e roles
UsersModule      cadastro, perfil e persistência de usuários
CountriesModule  catálogo, editorial e sincronização
```

A aplicação depende de contratos internos:

```text
UserRepository       → PrismaUserRepository
CountryRepository    → PrismaCountryRepository
CountrySourceGateway → RestCountriesGateway
CountrySyncExecutor  → NestCountrySyncExecutor
PasswordHasher       → BcryptPasswordHasher
TokenService         → JwtTokenService
```

## Requisitos

- Node.js 24 ou versão compatível;
- pnpm 11;
- PostgreSQL;
- chave da REST Countries v5 para sincronização.

## Instalação

### Opção recomendada: Docker Compose

O ambiente completo pode ser iniciado sem instalar PostgreSQL localmente:

```bash
docker compose up -d --build
docker compose ps
```

O bootstrap do container é automático:

```text
PostgreSQL saudável
→ prisma migrate deploy
→ seed idempotente, quando RUN_DATABASE_SEED=true
→ início da API
→ health check
```

Por padrão, a API fica em `http://localhost:3000`, o Swagger em
`http://localhost:3000/docs` e o PostgreSQL em `localhost:5432`.

Para acompanhar o bootstrap ou encerrar:

```bash
docker compose logs -f api
docker compose down
```

`docker compose down --volumes` também remove os dados locais do PostgreSQL.

Os valores padrão são apenas para desenvolvimento. Produção deve fornecer `.env` com
senhas e segredo JWT próprios.

### Opção no host

### 1. Preparar o ambiente

```bash
pnpm install
```

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

No PowerShell:

```powershell
Copy-Item .env.example .env
```

Altere pelo menos:

```dotenv
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/pocket_world?schema=public
JWT_ACCESS_TOKEN_SECRET=<segredo-com-pelo-menos-32-caracteres>
REST_COUNTRIES_API_KEY=<chave-da-api>
```

Para gerar um segredo JWT:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

### 2. Preparar o banco

```bash
pnpm db:generate
pnpm db:deploy
pnpm db:seed
```

A seed é idempotente e cria ou atualiza o administrador configurado por:

```dotenv
SEED_ADMIN_NAME=Pocket World Admin
SEED_ADMIN_EMAIL=admin@pocketworld.com
SEED_ADMIN_PASSWORD=ChangeMe123!
```

Troque a senha de exemplo fora do desenvolvimento.

### 3. Iniciar

```bash
pnpm dev
```

Por padrão:

- API: `http://localhost:3000`;
- Swagger: `http://localhost:3000/docs`;
- health check: `http://localhost:3000/health`.

## Scripts

| Comando               | Finalidade                                   |
| --------------------- | -------------------------------------------- |
| `pnpm dev`            | Executar em modo watch                       |
| `pnpm build`          | Gerar build NestJS                           |
| `pnpm start`          | Executar o build                             |
| `pnpm typecheck`      | Validar TypeScript                           |
| `pnpm test`           | Executar testes                              |
| `pnpm lint`           | Executar ESLint                              |
| `pnpm format`         | Formatar arquivos                            |
| `pnpm format:check`   | Verificar formatação                         |
| `pnpm db:generate`    | Gerar Prisma Client                          |
| `pnpm db:migrate`     | Criar/aplicar migration em desenvolvimento   |
| `pnpm db:deploy`      | Aplicar migrations existentes                |
| `pnpm db:seed`        | Criar ou atualizar o administrador           |
| `pnpm countries:sync` | Sincronizar países manualmente pelo terminal |

## Docker e deploy

O `Dockerfile` usa dois stages:

1. `build`: instala dependências, gera Prisma Client e compila o NestJS;
2. `runtime`: reutiliza o artefato validado e executa o entrypoint.

Antes de aceitar requisições, `docker-entrypoint.sh` executa:

```text
pnpm db:deploy
pnpm db:seed       # somente quando RUN_DATABASE_SEED=true
pnpm start
```

Assim, cada nova imagem aplica migrations pendentes antes do start. No Compose local, a
seed vem habilitada para provisionar o administrador. Em produção, pode ser habilitada
no primeiro deploy e depois desabilitada, pois ela atualiza nome, senha e role do admin.

Configuração mínima recomendada para produção:

```dotenv
NODE_ENV=production
RUN_DATABASE_SEED=false
JWT_ACCESS_TOKEN_SECRET=<segredo-forte>
POSTGRES_PASSWORD=<senha-forte>
SEED_ADMIN_PASSWORD=<senha-forte>
REST_COUNTRIES_API_KEY=<chave-real>
```

## Variáveis de ambiente

| Variável                            | Finalidade                                |
| ----------------------------------- | ----------------------------------------- |
| `NODE_ENV`                          | Ambiente da aplicação                     |
| `PORT`                              | Porta HTTP                                |
| `DATABASE_URL`                      | Conexão PostgreSQL                        |
| `JWT_ACCESS_TOKEN_SECRET`           | Segredo de assinatura JWT                 |
| `JWT_ACCESS_TOKEN_EXPIRES_IN`       | Validade do access token                  |
| `CORS_ORIGIN`                       | Origens permitidas, separadas por vírgula |
| `SEED_ADMIN_NAME`                   | Nome do administrador inicial             |
| `SEED_ADMIN_EMAIL`                  | E-mail do administrador inicial           |
| `SEED_ADMIN_PASSWORD`               | Senha do administrador inicial            |
| `REST_COUNTRIES_API_URL`            | Base URL da REST Countries                |
| `REST_COUNTRIES_API_KEY`            | Chave usada somente no servidor           |
| `REST_COUNTRIES_REQUEST_TIMEOUT_MS` | Timeout de cada tentativa externa         |
| `API_PORT`                           | Porta publicada da API pelo Compose       |
| `POSTGRES_PORT`                      | Porta publicada do PostgreSQL             |
| `POSTGRES_DB`                        | Nome do banco criado pelo Compose          |
| `POSTGRES_USER`                      | Usuário do PostgreSQL                      |
| `POSTGRES_PASSWORD`                  | Senha do PostgreSQL                        |
| `RUN_DATABASE_SEED`                  | Executar seed antes do start do container  |

## Autenticação

### Cadastro

```http
POST /api/v1/auth/register
Content-Type: application/json
```

```json
{
  "name": "Ana Silva",
  "email": "ana@example.com",
  "birthDate": "1998-05-21",
  "password": "Pocket123!"
}
```

Todo cadastro público recebe `USER`. O payload não aceita `role`.

### Login

```http
POST /api/v1/auth/login
Content-Type: application/json
```

```json
{
  "email": "ana@example.com",
  "password": "Pocket123!"
}
```

Resposta:

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": 3600
}
```

Use o token em rotas protegidas:

```http
Authorization: Bearer <accessToken>
```

### Perfil

```http
GET /api/v1/me
Authorization: Bearer <accessToken>
```

Essa rota aceita `USER` e `ADMIN`.

## Países

### Modelo

Os dados possuem donos distintos:

```text
Country
├── CountryExternalData       snapshot atualizado pelo worker
├── CountryTranslation[]      nomes localizados
└── CountryEditorialSection[] conteúdo manual
    └── CountryEditorialSource[]
```

`CountryExternalData` armazena região, capital, área, população, bandeira, fronteiras,
moedas, idiomas, fusos, TLDs e coordenadas.

As seções editoriais suportam:

```text
INTRODUCTION  TERRITORY  GEOGRAPHY  HISTORY  CULTURE  CUSTOMS
CUISINE       RELIGION   FLAG       SPORTS   CURIOSITIES
```

`structuredContent` comporta cronologias, pratos, cores da bandeira e conquistas
esportivas, como no conteúdo atual do Afeganistão.

### Leitura pública

```http
GET /api/v1/countries?locale=pt-BR
GET /api/v1/countries/afghanistan?locale=pt-BR
```

Locales aceitos:

```text
pt-BR
en
```

### Conteúdo editorial administrativo

```http
PUT /api/v1/admin/countries/AF/editorial/pt-BR/CULTURE
Authorization: Bearer <adminAccessToken>
Content-Type: application/json
```

```json
{
  "title": "Cultura",
  "summary": "Poesia, música e artesanato refletem uma sociedade diversa.",
  "paragraphs": [
    "Dari e pashto são idiomas oficiais.",
    "A tradição cultural inclui poesia, música, tapetes e miniaturas."
  ],
  "structuredContent": {
    "highlights": ["rubab", "Nowruz"]
  },
  "position": 4,
  "sources": [
    {
      "label": "Intangible cultural heritage in Afghanistan",
      "publisher": "UNESCO",
      "url": "https://ich.unesco.org/en/state/afghanistan-AF",
      "accessedAt": "2026-07-27"
    }
  ]
}
```

Somente `ADMIN` pode criar ou alterar seções. O worker externo não possui operação que
escreva nessas tabelas.

## Sincronização dos países

### Agendamento automático

`CountrySyncScheduler` executa todos os dias às `03:00` no timezone
`America/Sao_Paulo`.

O scheduler funciona enquanto a aplicação estiver em execução. Se a hospedagem suspender
o processo, será necessário usar o comando manual ou um cron externo.

### Endpoint manual

```http
POST /api/v1/admin/countries/sync
Authorization: Bearer <adminAccessToken>
```

Exemplo de resposta:

```json
{
  "runId": "uuid",
  "fetchedCount": 254,
  "createdCount": 0,
  "updatedCount": 3,
  "unchangedCount": 251,
  "attemptCount": 3,
  "finishedAt": "2026-07-29T06:00:12.000Z"
}
```

Se já houver sincronização ativa, o endpoint retorna `409` com
`COUNTRY_SYNC_ALREADY_RUNNING`.

### Garantias

- paginação de 100 países;
- somente campos utilizados são solicitados;
- até três tentativas por página;
- timeout configurável;
- validação Zod do payload externo;
- validação global de ISO, slugs e fronteiras;
- advisory lock contra concorrência;
- persistência transacional;
- hash para detectar alterações reais;
- falhas registradas em `country_sync_runs`;
- preservação do último snapshot válido;
- nenhuma exclusão automática por ausência isolada.

## Matriz de acesso

| Método | Endpoint                                                  | Público | USER | ADMIN |
| ------ | --------------------------------------------------------- | :-----: | :--: | :---: |
| `POST` | `/api/v1/auth/register`                                   |   Sim   | Sim  |  Sim  |
| `POST` | `/api/v1/auth/login`                                      |   Sim   | Sim  |  Sim  |
| `GET`  | `/api/v1/me`                                              |   Não   | Sim  |  Sim  |
| `GET`  | `/api/v1/countries`                                       |   Sim   | Sim  |  Sim  |
| `GET`  | `/api/v1/countries/:slug`                                 |   Sim   | Sim  |  Sim  |
| `POST` | `/api/v1/admin/countries/sync`                            |   Não   | Não  |  Sim  |
| `PUT`  | `/api/v1/admin/countries/:alpha2/editorial/:locale/:type` |   Não   | Não  |  Sim  |
| `GET`  | `/health`                                                 |   Sim   | Sim  |  Sim  |

## Estrutura principal

```text
src/
├── modules/
│   ├── auth/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── presentation/
│   ├── users/
│   │   ├── application/
│   │   ├── domain/
│   │   ├── infrastructure/
│   │   └── presentation/
│   └── countries/
│       ├── application/
│       ├── domain/
│       ├── infrastructure/
│       └── presentation/
├── shared/
│   ├── domain/
│   ├── infrastructure/
│   ├── presentation/
│   └── security/
├── app.module.ts
└── main.ts
```

## Qualidade

Execute antes de enviar alterações:

```bash
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm lint
```

O schema também pode ser validado com:

```bash
pnpm prisma validate
```

## Limitações atuais

- não há refresh token ou revogação;
- não há recuperação de senha ou MFA;
- não há Redis;
- não há módulo de favoritos;
- não há módulo de jogos;
- o scheduler interno depende de uma instância ativa da aplicação;
- o conteúdo editorial existente no frontend ainda precisa ser migrado para o banco.
