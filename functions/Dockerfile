FROM node:20-slim

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY tsconfig.json ./
COPY src ./src
RUN npm install -D typescript && npm run build && npm prune --omit=dev

ENV PORT=8080
EXPOSE 8080

CMD ["node", "lib/localServer.js"]
