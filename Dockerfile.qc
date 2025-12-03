FROM zcr.zingplay.com/d/node:20-alpine AS builder

WORKDIR /app
COPY ./ /app

RUN npm install --force \
    && npm run build-qc

FROM zcr.zingplay.com/d/nginx:alpine
WORKDIR /zps/the-creator
COPY --from=builder /app/out .
