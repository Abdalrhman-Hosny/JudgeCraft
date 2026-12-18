FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=docker:27-cli /usr/local/bin/docker /usr/local/bin/docker
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY packages/db/package.json packages/db/
COPY packages/shared/package.json packages/shared/
RUN npm ci --include=dev --no-audit --no-fund
COPY . .
USER node
# api, worker and migrate use this same image with a different command (see docker-compose.yml)
CMD ["npx", "tsx", "apps/api/src/server.ts"]
