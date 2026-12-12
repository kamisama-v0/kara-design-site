# syntax=docker/dockerfile:1
FROM oven/bun:1.4.2 AS bun
FROM node:22-bookworm-slim AS install-base
WORKDIR /app
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
COPY package.json bun.lock ./

FROM install-base AS build
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM install-base AS prod-deps
RUN bun install --production --frozen-lockfile

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=5180
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/build ./build
COPY --from=build /app/dist ./dist
USER node
EXPOSE 5180
HEALTHCHECK --interval=15s --timeout=4s --start-period=15s CMD ["node","-e","fetch('http://127.0.0.1:5180/healthz').then(async r=>{if(!r.ok||(await r.json()).service!=='kara-showcase')process.exit(1)}).catch(()=>process.exit(1))"]
CMD ["node","build/server/main.js"]
