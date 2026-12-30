FROM node:24-alpine AS budowa
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json vite.config.ts rolldown.config.ts gra.html ./
COPY scripts scripts
COPY public public
COPY src src
RUN npm run build

# Serwer to kilka plików bez zależności, więc obraz ma tylko Node i katalog dist
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4700 DANE=/dane/swiat.db
COPY --from=budowa /app/dist ./
RUN mkdir /dane && chown node:node /dane
USER node
EXPOSE 4700
HEALTHCHECK --interval=20s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:4700/api/stan').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
# Node sam wziąłby tu na stertę połowę z 900 MB. Bufory, wątek sieci i sam program zajmują razem do 350 MB, więc sterta dostaje resztę.
CMD ["node", "--max-old-space-size=520", "--max-semi-space-size=16", "server.mjs"]