# gameWE web - container image.
#
#   docker build -t gamewe-web .
#   docker run -d --name gamewe-web -p 127.0.0.1:3000:3000 \
#     --env-file /etc/gamewe/web/web.env gamewe-web
#
# All settings are environment variables, see .env.example. BASE_PATH (e.g.
# /new behind a reverse proxy) is applied when the container starts.

# Multi-arch: linux/amd64, linux/arm64 and linux/riscv64. The build runs on
# the build machine's platform (SWC has no riscv64 build; the output is
# plain JavaScript); only sharp, the one native module (map pictures of the
# banners), is swapped for the target's musl build (tools/sharp-target.sh;
# riscv64 has none and uses sharp's WebAssembly build). The banners
# themselves use next/og (WebAssembly).
# Base images pinned by digest, so Dependabot can update them (a new digest
# behind the same tag is an Alpine or Node patch).
FROM --platform=$BUILDPLATFORM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS build
# Latest npm, without the "new version available" notice.
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
RUN npm install -g npm@12.2.3
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Built with a placeholder sub path; scripts/set-base-path.sh puts the real
# one in at start.
ENV NEXT_TELEMETRY_DISABLED=1 \
    BASE_PATH=/__gamewe_base__
RUN npm run build
ARG TARGETARCH
RUN tools/sharp-target.sh .next/standalone "$TARGETARCH" musl

# Named so the build workflow can rebuild this stage without the cache
# (no-cache-filters): otherwise apk upgrade below comes from the cache and
# never takes in new Alpine fixes while the base digest stays the same.
# Alpine with its nodejs package, as the node image has no riscv64; the
# user node keeps the uid/gid 1000 of the node image (existing volumes).
FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS runtime
ARG VERSION=dev
LABEL org.opencontainers.image.title="gamewe-web" \
      org.opencontainers.image.description="gameWE statistics website and admin area" \
      org.opencontainers.image.licenses="GPL-3.0-or-later" \
      org.opencontainers.image.version="${VERSION}"
WORKDIR /app
# Owned by node: scripts/set-base-path.sh edits server.js here at start.
# Alpine security updates that are newer than the base image, and node
# alone: no npm (create-admin runs with node directly), so nothing extra for
# the image scan to find.
RUN apk upgrade --no-cache \
 && apk add --no-cache nodejs \
 && addgroup -S -g 1000 node \
 && adduser -S -D -H -u 1000 -G node -h /app -s /sbin/nologin node \
 && chown node:node /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    GAMEWE_DOCKER=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    BASE_PATH=
COPY --from=build --chown=node:node /src/.next/standalone ./
COPY --from=build --chown=node:node /src/.next/static ./.next/static
COPY --from=build --chown=node:node /src/public ./public
COPY --from=build --chown=node:node /src/scripts ./scripts
COPY --from=build --chown=node:node /src/templates ./templates
COPY --from=build --chown=node:node /src/overviews ./overviews
COPY --from=build --chown=node:node /src/map-images ./map-images
COPY --from=build --chown=node:node /src/LICENSE /src/THIRD-PARTY-LICENSES.md ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+(process.env.BASE_PATH||'').replace(/[\"']/g,'').replace(/\/+$/,'')+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]
CMD ["node", "-r", "./scripts/access-log.cjs", "server.js"]
