FROM node:22-slim

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json turbo.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/checks/package.json packages/checks/package.json
COPY packages/engine/package.json packages/engine/package.json
COPY packages/schemas/package.json packages/schemas/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN pnpm install --frozen-lockfile

COPY packages ./packages
COPY apps ./apps
COPY content ./content

RUN pnpm --filter @mlab/web build

ENV NODE_ENV=production
ENV SERVE_STATIC=true
ENV AI_TUTOR_MODE=builtin
ENV PGLITE_DIR=/data/pg
ENV API_HOST=0.0.0.0
ENV PORT=3001

EXPOSE 3001

CMD ["pnpm", "--filter", "@mlab/api", "start"]
