# Arquitetura do Pocket World API

Este documento descreve a arquitetura implementada e a direção de evolução do backend.

## 1. Objetivo

O Pocket World API será o backend do Pocket World. Sua primeira versão deve:

- cadastrar e autenticar usuários;
- manter o perfil de cada usuário;
- disponibilizar o catálogo de países;
- armazenar informações estruturadas e conteúdo editorial dos países;
- permitir que cada usuário salve seus países favoritos;
- sincronizar diariamente os dados provenientes de uma API externa;
- criar uma base segura para jogos, partidas, pontuações e rankings no futuro.

A solução começa como um **monólito modular**. Os módulos possuem responsabilidades e dependências bem definidas, mas são implantados como uma única aplicação e utilizam o mesmo PostgreSQL.

## 2. Decisões iniciais

| Tema                       | Decisão                                                 |
| -------------------------- | ------------------------------------------------------- |
| Arquitetura de implantação | Monólito modular                                        |
| Organização interna        | Clean Architecture                                      |
| Framework sugerido         | NestJS                                                  |
| Banco de dados             | PostgreSQL                                              |
| ORM sugerido               | Prisma                                                  |
| Contrato HTTP              | REST documentado com OpenAPI/Swagger                    |
| Sincronização externa      | Job diário, idempotente e protegido contra concorrência |
| Cache Redis                | Não faz parte da primeira versão                        |
| Jogos e pontuações         | Evolução futura, sem abstrações antecipadas             |

## 3. Visão geral

```text
Pocket World (Next.js)
          |
          | HTTPS / JSON
          v
Pocket World API (NestJS)
├── Auth
├── Users
├── Countries
├── Favorites
└── Games (futuro)
          |
          v
PostgreSQL

API externa de países
          |
          | sincronização diária
          v
Countries
```

O frontend não deve consultar diretamente a API externa. O Pocket World API mantém uma cópia validada dos dados e se torna a fonte utilizada pelo produto.

## 4. Princípios arquiteturais

### 4.1 Clean Architecture

As dependências apontam para as regras internas:

```text
presentation → application → domain
infrastructure ──implementa portas──> application/domain
```

Responsabilidades:

- `domain`: entidades, Value Objects, enums, erros e regras puras;
- `application`: casos de uso, inputs, outputs e portas;
- `infrastructure`: Prisma, PostgreSQL, JWT, hash de senha, API externa, scheduler e, futuramente, Redis;
- `presentation`: controllers, DTOs HTTP, validação, guards e documentação Swagger.

Regras:

- domínio e aplicação não dependem de NestJS, Prisma ou contratos HTTP;
- controllers não acessam Prisma e não implementam regras de negócio;
- models do Prisma não saem da infraestrutura;
- casos de uso dependem de portas, não de implementações externas;
- erros de negócio são traduzidos para HTTP em um ponto central;
- DTO HTTP não é input de caso de uso;
- outputs de aplicação não recebem decorators Swagger.

### 4.2 KISS e evolução incremental

- começar com uma aplicação e um banco;
- não criar microsserviços sem necessidade de deploy ou escala independente;
- não adicionar Redis antes de existir um gargalo mensurado;
- não criar estruturas de jogos antes das regras de jogos serem definidas;
- extrair abstrações somente quando houver reutilização ou variação concreta.

### 4.3 Segurança

- senhas são armazenadas apenas como hash seguro;
- tokens, hashes de senha e documentos sensíveis nunca são registrados em logs;
- o backend é a autoridade sobre favoritos, partidas, respostas e pontuações;
- respostas de autenticação não revelam se determinado e-mail existe;
- toda entrada HTTP é validada e campos desconhecidos são rejeitados;
- secrets são fornecidos por variáveis de ambiente e não são versionados.

## 5. Módulos

### 5.1 Auth

Responsável por:

- login;
- emissão e validação de tokens;
- guards e identidade autenticada;
- renovação de sessão, caso refresh tokens sejam adotados;
- proteção contra tentativas excessivas.

Não é responsável por:

- persistir diretamente usuários;
- gerenciar países ou favoritos;
- calcular pontuação de jogos.

O cadastro público pode ser exposto pelo módulo de autenticação, mas deve delegar a criação ao caso de uso pertencente a `Users`.

### 5.2 Users

Responsável por:

- agregado `User`;
- cadastro;
- perfil;
- normalização e unicidade de e-mail;
- persistência do usuário;
- preferências gerais que realmente pertençam à conta.

Não deve assinar JWT nem conhecer DTOs HTTP.

### 5.3 Countries

Responsável por:

- catálogo de países;
- nomes localizados;
- códigos ISO;
- bandeiras;
- capital, região, população, área e demais dados estruturados;
- conteúdo editorial localizado;
- fontes editoriais;
- consulta e filtragem;
- sincronização da fonte externa.

O conteúdo editorial inclui, por exemplo:

- território;
- geografia;
- história;
- cultura;
- costumes;
- culinária;
- religião;
- bandeira;
- esportes;
- curiosidades.

Dados externos e conteúdo editorial possuem donos diferentes. A sincronização automática nunca deve sobrescrever história, cultura, curiosidades ou qualquer outro conteúdo mantido editorialmente.

### 5.4 Favorites

Responsável pelo vínculo entre usuários e países favoritos.

Invariantes iniciais:

- o usuário precisa existir;
- o país precisa existir;
- o mesmo país não pode ser favoritado duas vezes pelo mesmo usuário;
- remover um favorito inexistente deve produzir um resultado idempotente ou um erro de negócio definido pelo contrato.

Embora seja um módulo conceitual, sua persistência pode usar uma tabela associativa simples no mesmo PostgreSQL.

### 5.5 Games — futuro

Será responsável por:

- tipos de jogos;
- geração de perguntas;
- sessões de jogo;
- respostas;
- cálculo de pontuação;
- histórico de partidas;
- rankings, se fizerem parte das regras do produto.

Possíveis jogos:

- relacionar bandeiras a países;
- escrever o nome do país apresentado por uma bandeira;
- identificar capitais, regiões ou idiomas;
- responder sequências de países sob limite de tempo.

O frontend pode controlar animações e interação visual, mas o backend deve validar respostas e calcular a pontuação quando houver competição, histórico ou ranking.

Este módulo não precisa existir na primeira entrega.

## 6. Modelo de dados inicial

O modelo abaixo é conceitual. As migrations devem refletir apenas requisitos implementados.

### 6.1 Usuários

```text
users
- id
- name
- email
- password_hash
- created_at
- updated_at
```

Regras:

- `email` possui índice único;
- o e-mail é normalizado antes de consultas e persistência;
- `password_hash` nunca aparece em respostas.

### 6.2 Países

```text
countries
- id
- alpha2
- alpha3
- numeric_code
- slug
- region
- subregion
- capital
- area_km2
- population
- latitude
- longitude
- flag_emoji
- flag_svg_url
- flag_png_url
- external_data (JSONB, quando necessário)
- source_updated_at
- last_external_sync_at
- created_at
- updated_at
```

Regras:

- `alpha2`, `alpha3` e `slug` possuem índices únicos;
- relações usam o identificador interno do país;
- sincronizações localizam o país por código ISO, nunca pelo nome;
- arrays pouco consultados podem começar em `JSONB`;
- tabelas relacionais adicionais devem ser criadas quando filtros, integridade ou consultas justificarem.

### 6.3 Nomes localizados

```text
country_translations
- id
- country_id
- locale
- common_name
- official_name
- aliases
- created_at
- updated_at

UNIQUE(country_id, locale)
```

### 6.4 Conteúdo editorial

```text
country_contents
- id
- country_id
- locale
- introduction
- curiosities
- status
- reviewed_at
- created_at
- updated_at

UNIQUE(country_id, locale)
```

```text
country_content_sections
- id
- country_content_id
- section_key
- title
- summary
- paragraphs
- structured_content (JSONB)
- position
- created_at
- updated_at
```

```text
country_content_sources
- id
- country_content_id
- label
- publisher
- url
- accessed_at
- created_at
- updated_at
```

`structured_content` pode guardar estruturas específicas, como cronologias, pratos, cores da bandeira e conquistas esportivas, sem exigir uma tabela para cada variação editorial.

### 6.5 Favoritos

```text
user_favorite_countries
- user_id
- country_id
- created_at

PRIMARY KEY(user_id, country_id)
```

As chaves estrangeiras preservam a integridade entre usuários e países.

## 7. Sincronização diária dos países

### 7.1 Fluxo

```text
cron diário
→ obtém lock
→ consulta a API externa
→ valida o payload completo
→ converte para o modelo interno
→ verifica consistência
→ executa upserts no PostgreSQL
→ registra o resultado
→ libera o lock
```

Uma execução diária, preferencialmente em horário de baixo tráfego, é suficiente para a primeira versão.

### 7.2 Regras da sincronização

- usar códigos ISO como identidade externa;
- validar o conjunto antes de modificar o banco;
- não apagar automaticamente um país ausente em uma única resposta;
- atualizar somente campos pertencentes à fonte externa;
- preservar todo conteúdo editorial;
- evitar updates quando os valores não mudaram;
- aplicar timeout e quantidade limitada de tentativas com backoff;
- impedir execuções concorrentes;
- não registrar payloads completos;
- manter a operação idempotente.

### 7.3 Execução

Em desenvolvimento:

```bash
pnpm countries:sync
```

Em produção, a preferência é um cron da plataforma executando um comando ou worker da aplicação. Isso evita que todas as réplicas do servidor HTTP iniciem o mesmo job.

Como proteção adicional, pode ser usado um advisory lock do PostgreSQL. Se o scheduler interno do NestJS for adotado inicialmente, o lock é obrigatório quando existir mais de uma réplica.

### 7.4 Histórico

```text
country_sync_runs
- id
- status
- started_at
- finished_at
- fetched_count
- created_count
- updated_count
- unchanged_count
- rejected_count
- error_summary
```

O histórico permite diagnosticar falhas sem armazenar dados externos ou pessoais desnecessários.

## 8. API HTTP inicial

Exemplo de contrato inicial:

```http
POST   /auth/register
POST   /auth/login
POST   /auth/refresh
POST   /auth/logout

GET    /users/me
PATCH  /users/me

GET    /countries
GET    /countries/:slug

GET    /users/me/favorite-countries
PUT    /users/me/favorite-countries/:countryId
DELETE /users/me/favorite-countries/:countryId
```

Filtros e paginação de países devem ser definidos pelo contrato HTTP, sem expor detalhes do Prisma.

O `locale` pode ser informado por uma convenção única, por exemplo `Accept-Language` ou query parameter. A decisão deve ser documentada e aplicada consistentemente.

## 9. Integração com o frontend atual

O frontend Pocket World já possui uma porta `CountryRepository` e uma implementação baseada no snapshot local. A migração pode ocorrer em etapas:

1. manter o snapshot atual como fonte durante o desenvolvimento do backend;
2. implementar o catálogo e a importação no Pocket World API;
3. criar no frontend uma implementação HTTP de `CountryRepository`;
4. validar equivalência entre o modelo local e a resposta da API;
5. trocar a composição para o repositório HTTP;
6. remover o snapshot somente depois que o backend estiver estável.

Essa transição preserva os casos de uso e reduz alterações na interface.

## 10. Cache e Redis

Redis não faz parte da primeira versão. O volume de países é pequeno e o PostgreSQL, com índices adequados, atende às leituras iniciais.

Redis poderá ser introduzido quando métricas demonstrarem necessidade, especialmente para:

- rankings;
- rate limiting distribuído;
- sessões temporárias de jogos;
- filas;
- cache de consultas muito acessadas;
- placares com atualização frequente.

Caso seja usado para países, o padrão recomendado é cache-aside:

```text
requisição
→ consulta Redis
→ cache miss
→ consulta PostgreSQL
→ preenche Redis com TTL
→ retorna resposta
```

Após uma sincronização, as chaves afetadas devem ser invalidadas. PostgreSQL continua sendo a fonte de verdade.

## 11. Possível extração para microsserviços

Um módulo somente deve ser extraído quando existir uma razão operacional concreta, como:

- necessidade de deploy independente;
- carga e escala muito diferentes;
- uso do catálogo por vários produtos;
- equipe com responsabilidade independente;
- requisito de isolamento;
- ciclo de evolução incompatível com o restante da aplicação.

O primeiro candidato poderia ser `Countries`, caso se torne um catálogo compartilhado. `Games` também pode ser extraído no futuro se partidas em tempo real exigirem escala específica.

Até lá, manter módulos bem separados dentro do monólito oferece fronteiras claras com menor custo operacional.

## 12. Estrutura sugerida

```text
src/
├── modules/
│   ├── auth/
│   │   ├── application/
│   │   ├── domain/
│   │   ├── infrastructure/
│   │   └── presentation/
│   ├── users/
│   │   ├── application/
│   │   ├── domain/
│   │   ├── infrastructure/
│   │   └── presentation/
│   ├── countries/
│   │   ├── application/
│   │   ├── domain/
│   │   ├── infrastructure/
│   │   └── presentation/
│   └── favorites/
│       ├── application/
│       ├── domain/
│       ├── infrastructure/
│       └── presentation/
├── shared/
│   ├── application/
│   ├── domain/
│   ├── infrastructure/
│   └── presentation/
└── main.ts
```

`shared` recebe apenas conceitos genuinamente transversais. Não devem ser criados diretórios genéricos como `utils`, `helpers` ou `common` para comportamentos que pertencem claramente a um módulo.

## 13. Fases de entrega

### Fase 1 — fundação

- projeto NestJS;
- configuração validada por ambiente;
- PostgreSQL e Prisma;
- tratamento global de erros;
- validação global;
- logs estruturados;
- health check;
- OpenAPI;
- quality gates.

### Fase 2 — usuários e autenticação

- cadastro;
- login;
- consulta e alteração do perfil;
- hash seguro de senha;
- autorização das rotas privadas;
- testes unitários e E2E.

### Fase 3 — países

- modelo e migrations;
- importação inicial;
- sincronização diária;
- listagem e detalhe;
- nomes localizados;
- conteúdo editorial e fontes;
- integração do frontend via HTTP.

### Fase 4 — favoritos

- adicionar favorito;
- remover favorito;
- listar favoritos;
- integração com a conta do usuário.

### Fase 5 — jogos

- definir regras do primeiro jogo;
- modelar sessão, pergunta, resposta e pontuação;
- manter snapshot suficiente das perguntas;
- adicionar histórico;
- avaliar ranking e Redis somente conforme a necessidade.

## 14. Critérios para a primeira versão

A primeira versão estará arquiteturalmente pronta quando:

- usuários puderem se cadastrar e autenticar;
- rotas privadas identificarem o usuário;
- países forem servidos pelo PostgreSQL;
- a sincronização for validada, idempotente e observável;
- conteúdo editorial não for sobrescrito pelo importador;
- favoritos possuírem integridade e unicidade;
- o frontend consumir o backend sem depender da API externa;
- testes cobrirem regras de domínio, casos de uso e contratos HTTP essenciais;
- migrations e documentação puderem reproduzir o ambiente.

## 15. Implementação do catálogo e conteúdo editorial

O catálogo persiste uma identidade estável em `countries`, usando os códigos ISO como
chaves externas. Os dados pertencentes à REST Countries ficam em
`country_external_data`, em relação 1:1, e os nomes localizados ficam em
`country_translations`.

O conteúdo manual não compartilha colunas com o snapshot externo.
`country_editorial_sections` representa uma seção por país, idioma e tipo. Parágrafos
ficam em JSONB e estruturas específicas — cronologias, pratos, bandeiras e conquistas
esportivas — ficam em `structured_content`. Cada seção possui fontes próprias em
`country_editorial_sources`, incluindo publicador, URL e data de acesso.

As leituras editoriais são públicas para consumo do Pocket World. Somente `ADMIN` pode
criar ou alterar conteúdo editorial. A sincronização externa não recebe uma porta capaz
de escrever nessas tabelas.

`CountrySyncScheduler` agenda o worker diariamente às 03:00 no timezone
`America/Sao_Paulo`; `pnpm countries:sync` permanece como entrada manual. O worker pagina
a REST Countries v5 com 100 registros por requisição, limita o payload por
`response_fields`, aplica até três tentativas por página e valida todo o conjunto antes
da transação. Um advisory lock impede concorrência entre réplicas; somente a vencedora
cria um registro de execução. Falhas são registradas em `country_sync_runs` e nunca
removem nem substituem o último snapshot válido.

Administradores também podem disparar o mesmo caso de uso por
`POST /api/v1/admin/countries/sync`. Cron e endpoint dependem de
`SynchronizeCountriesUseCase`; o endpoint não acessa o worker ou Prisma diretamente.

O worker depende somente da porta de aplicação `CountrySourceGateway`.
`RestCountriesGateway` é o adapter de infraestrutura responsável por HTTP, autenticação,
paginação, retry, validação Zod e mapeamento para `CountrySnapshot`. Assim, aplicação e
domínio não conhecem o formato da REST Countries nem dependem do Zod.

## 16. Containers e inicialização

O deploy usa uma imagem Docker multi-stage:

```text
build
→ pnpm install --frozen-lockfile
→ prisma generate
→ nest build

runtime
→ prisma migrate deploy
→ seed opcional e idempotente
→ node dist/main.js
```

O Compose local contém `postgres` e `api`. A API depende do health check do PostgreSQL e
somente inicia depois das migrations. Seu próprio health check consulta `/health`.

`RUN_DATABASE_SEED=true` automatiza o provisionamento local do administrador. Em
produção, a flag pode ser habilitada no primeiro deploy e desabilitada depois. Migrations
continuam obrigatórias em todo startup.

O volume nomeado `postgres_data` mantém os dados entre recriações dos containers.
