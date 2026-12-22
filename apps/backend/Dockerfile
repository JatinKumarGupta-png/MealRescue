FROM node:22-alpine AS base

WORKDIR /app

COPY package.json package-lock.json* ./
COPY apps/backend/package.json ./apps/backend/

RUN npm ci --workspace=apps/backend --omit=dev

COPY apps/backend ./apps/backend

WORKDIR /app/apps/backend
RUN npx prisma generate

RUN mkdir -p uploads

EXPOSE 5000

CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
