FROM node:22-alpine AS builder
WORKDIR /app

COPY server/package*.json ./server/
RUN npm --prefix server install

COPY web/package*.json ./web/
RUN npm --prefix web install

COPY server ./server
COPY web ./web

RUN npm --prefix server run build && npm --prefix web run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/server/package*.json ./server/
RUN npm --prefix server install --omit=dev
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/web/dist ./web/dist

EXPOSE 3400
CMD ["node", "server/dist/index.js"]
