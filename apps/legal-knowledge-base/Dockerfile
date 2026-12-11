FROM node:22-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY src ./src
COPY data/sources/tap/fixtures ./data/sources/tap/fixtures
COPY data/sources/tap/normalized/README.md ./data/sources/tap/normalized/README.md

RUN npm run sample:prepare

ENV PORT=4001
EXPOSE 4001

CMD ["npm", "run", "lkb:server:prod"]