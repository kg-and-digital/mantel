# Mantel: one container serving the app, the API and the files (PocketBase), for Railway.
# Data lives in /pb_data: mount a persistent volume there. Run ONE replica only (SQLite).

# 1. Build the web app (vite writes it to pocketbase/pb_public).
FROM node:24-alpine AS web
WORKDIR /app
COPY web/package.json web/package-lock.json web/
RUN npm --prefix web ci
COPY . .
RUN npm --prefix web run build

# 2. Fetch the pinned PocketBase release and check it against the published checksums.
FROM alpine:3.22 AS pocketbase
ARG PB_VERSION=0.40.6
ARG TARGETARCH=amd64
WORKDIR /tmp/pb
RUN apk add --no-cache unzip wget \
 && ZIP="pocketbase_${PB_VERSION}_linux_${TARGETARCH}.zip" \
 && wget -q "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/${ZIP}" \
 && wget -q "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/checksums.txt" \
 && grep " ${ZIP}\$" checksums.txt | sha256sum -c - \
 && unzip -q "${ZIP}" pocketbase

# 3. The running image: just PocketBase, the migrations and hooks, and the built app.
FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata
COPY --from=pocketbase /tmp/pb/pocketbase /pb/pocketbase
COPY pocketbase/pb_migrations /pb/pb_migrations
COPY pocketbase/pb_hooks /pb/pb_hooks
COPY --from=web /app/pocketbase/pb_public /pb/pb_public
EXPOSE 8080
# Railway sets PORT. No --dev, so rate limits are on. PB_ENCRYPTION_KEY (32 characters) encrypts stored settings.
CMD ["sh", "-c", "exec /pb/pocketbase serve --http=0.0.0.0:${PORT:-8080} --dir=/pb_data --migrationsDir=/pb/pb_migrations --hooksDir=/pb/pb_hooks --publicDir=/pb/pb_public --encryptionEnv=PB_ENCRYPTION_KEY"]
