FROM node:24-alpine AS build

RUN corepack enable

WORKDIR /app

ENV HUSKY=0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm db:generate && pnpm build

FROM node:24-alpine AS runtime

RUN corepack enable

WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /app ./

RUN chmod +x /app/docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
