FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY server ./server
COPY migrations ./migrations
COPY admin ./admin
COPY student ./student

EXPOSE 3000
CMD ["node", "server/index.js"]
