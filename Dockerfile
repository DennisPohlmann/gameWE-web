# gameWE web - container image.
#
#   docker build -t gamewe-web .
#   docker run -d --name gamewe-web -p 127.0.0.1:3000:3000 \
#     --env-file /etc/gamewe/web/web.env gamewe-web
#
# All settings are environment variables, see .env.example. BASE_PATH (e.g.
# /new behind a reverse proxy) is applied when the container starts.

# Base image written out in both FROM lines, pinned by digest, so Dependabot
# can update it (a new digest behind the same tag is an Alpine or Node patch).
# Alpine (musl): the app has no native modules; the banners use next/og
# (WebAssembly) and the build picks the musl builds of SWC and sharp.
FROM node:26-alpine@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f AS build
# Latest npm, without the "new version available" notice.
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
RUN npm install -g npm@12.2.2
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Built with a placeholder sub path; scripts/set-base-path.sh puts the real
# one in at start.
ENV NEXT_TELEMETRY_DISABLED=1 \
    BASE_PATH=/__gamewe_base__
RUN npm run build

# Named so the build workflow can rebuild this stage without the cache
# (no-cache-filters): otherwise apk upgrade below comes from the cache and
# never takes in new Alpine fixes while the base digest stays the same.
FROM node:26-alpine@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f AS runtime
ARG VERSION=dev
LABEL org.opencontainers.image.title="gamewe-web" \
      org.opencontainers.image.description="gameWE statistics website and admin area" \
      org.opencontainers.image.licenses="GPL-3.0-or-later" \
      org.opencontainers.image.version="${VERSION}"
WORKDIR /app
# Owned by node: scripts/set-base-path.sh edits server.js here at start.
# Alpine security updates that are newer than the base image. npm, npx,
# corepack and yarn (where the base still has it) are not needed at run time
# (create-admin runs with node directly) and only add packages for the image
# scan to find.
RUN chown node:node /app \
 && apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
      /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
      /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg /root/.npm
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
