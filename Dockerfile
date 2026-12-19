FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    g++ \
    python3 \
    openjdk-17-jdk-headless \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY server ./server
COPY migrations ./migrations
COPY admin ./admin
COPY student ./student
COPY login-page ./login-page

EXPOSE 3000
CMD ["node", "server/index.js"]
