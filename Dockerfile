FROM node:20-alpine AS builder

WORKDIR /app
COPY ./ /app

ENV NEXT_TELEMETRY_DISABLED=1

RUN npm install --force \
    && npm run build-qc

FROM zcr.zingplay.com/d/nginx:alpine
WORKDIR /zps/the-creator
COPY --from=builder /app/out .
