# Multi-stage para Cloud Run. Build con devDeps, runtime solo con prod deps -> imagen chica.
FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
# --omit=dev: no nos llevamos jest/eslint/etc al contenedor final.
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
# Cloud Run inyecta PORT (8080 por defecto); main.ts escucha en 0.0.0.0:$PORT.
EXPOSE 8080
CMD ["node", "dist/main.js"]
