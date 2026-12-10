FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    ffmpeg \
    fonts-liberation \
    fonts-dejavu-core \
    fonts-noto-color-emoji \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY tsconfig.json remotion.config.ts server.mjs ./
COPY lib ./lib
COPY public ./public
COPY src ./src

RUN npx remotion bundle src/index.ts --out-dir=build

ENV PORT=3005
ENV REMOTION_CONCURRENCY=2
ENV CHROME_PATH=/usr/bin/chromium

EXPOSE 3005

CMD ["node", "server.mjs"]
