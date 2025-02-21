FROM node:18-alpine AS builder

WORKDIR /app
COPY ./ /app

RUN npm install --force \
    && npm run build-production

FROM nginx:alpine
WORKDIR /zps/the-creator
COPY --from=builder /app/client .

