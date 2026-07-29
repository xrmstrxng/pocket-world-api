# Decisões

Este arquivo resume decisões vigentes. Motivações estruturais mais amplas estão em
[ARCHITECTURE.md](ARCHITECTURE.md), e os padrões empregados em
[DESIGN_PATTERNS.md](DESIGN_PATTERNS.md).

## Arquitetura

- A aplicação é um monólito modular NestJS.
- A organização interna segue Clean Architecture.
- PostgreSQL é a fonte de verdade e Prisma é o adapter de persistência.
- Portas injetáveis são classes abstratas usadas como tokens do NestJS.
- Controllers recebem DTOs, chamam casos de uso e não acessam Prisma.
- Domínio e aplicação não dependem de NestJS, Prisma, Zod ou Swagger.

## Usuários e autenticação

- Usuários possuem `name`, `email`, `birthDate`, `passwordHash` e `role`.
- E-mails são normalizados antes de consulta e persistência.
- Senhas usam bcrypt e nunca aparecem em respostas ou logs.
- Cadastro público cria exclusivamente a role `USER`.
- A role `ADMIN` é criada ou atualizada pela seed.
- O JWT é stateless e contém `sub` e `role`.
- `JwtAuthGuard` autentica; `RolesGuard` autoriza.
- Não há refresh token, revogação, recuperação de senha ou MFA nesta fase.

## Países

- `Country` mantém identidade estável por ISO e slug.
- Dados externos ficam em `CountryExternalData`, separados do conteúdo manual.
- Nomes localizados ficam em `CountryTranslation`.
- Moedas, idiomas, fronteiras, fusos, TLDs e listas semelhantes começam em JSONB.
- O frontend não consulta a REST Countries diretamente.
- O adapter solicita somente os campos utilizados.
- A API v5 é paginada em blocos de 100 registros.

## Conteúdo editorial

- Seções editoriais pertencem a um país, idioma e `EditorialSectionType`.
- Cada combinação país/idioma/tipo é única.
- Parágrafos ficam em JSONB.
- `structuredContent` comporta cronologias, pratos, bandeiras e esportes.
- Fontes possuem título, publicador, URL e data de acesso.
- Leitura editorial é pública para o frontend.
- Criação e alteração editorial exigem role `ADMIN`.
- A sincronização externa não possui operação que altere conteúdo editorial.

## Sincronização

- O scheduler interno executa diariamente às 03:00 em `America/Sao_Paulo`.
- O comando `pnpm countries:sync` permanece disponível para operação manual.
- `POST /api/v1/admin/countries/sync` permite disparo manual autenticado.
- Cron, comando e endpoint usam o mesmo worker.
- Cada página externa possui no máximo três tentativas com backoff.
- O payload completo é validado antes de qualquer atualização.
- A persistência do snapshot ocorre em transação.
- Um advisory lock do PostgreSQL impede execuções concorrentes.
- Réplicas que não obtêm o lock pulam sem registrar uma falha falsa.
- Erros ficam em `CountrySyncRun`; o snapshot anterior permanece disponível.
- Países ausentes em uma execução não são apagados automaticamente.
- Hashes distinguem dados criados, alterados e inalterados.

## Evolução

- Redis somente será introduzido diante de uma necessidade medida.
- Jogos e rankings continuam fora do escopo atual.
- `Countries` poderá ser extraído somente se surgir necessidade concreta de escala,
  equipe ou deploy independente.

## Docker e deploy

- O projeto usa Dockerfile multi-stage baseado em Node 24 Alpine.
- O build gera Prisma Client e compila o NestJS dentro da imagem.
- O entrypoint executa `prisma migrate deploy` antes de iniciar a API.
- O seed é idempotente e controlado por `RUN_DATABASE_SEED`.
- O Compose aguarda o health check do PostgreSQL antes de iniciar a API.
- Dados locais do PostgreSQL ficam em volume nomeado.
- O container da API possui health check HTTP em `/health`.
- Valores padrão do Compose são exclusivos para desenvolvimento.
