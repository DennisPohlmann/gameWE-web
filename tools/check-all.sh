#!/usr/bin/env bash
# The checks of the CI job "check" (.github/workflows/build.yml), run
# locally, e.g. from the pre-push hook (tools/install-hooks.sh): type check,
# tests, build and the Helm chart (lint, template, package). Not here: the
# image build and its Trivy scan (make image, see docs/DEVELOPMENT.md).
# The Node steps run in the image node:26 (the CI's Node.js), unless this
# script already runs in a container. Needs docker (or podman as docker),
# node_modules installed with node:26 (npm ci in that image) and helm.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

step() { printf '\n== %s\n' "$*"; }

if [ -f /.dockerenv ] || [ -f /run/.containerenv ]; then
  run() { "$@"; }
else
  command -v docker >/dev/null || { echo "check-all: docker not found, the Node steps run in node:26" >&2; exit 1; }
  # Rootless docker/podman maps the container's root to you; elsewhere run
  # as you, so no files owned by root land in the repo. --init: Ctrl-C stops
  # the container too (node as PID 1 ignores SIGINT).
  user=()
  docker info 2>/dev/null | grep -Eq '^\s*rootless(: true)?$' || user=(--user "$(id -u):$(id -g)" -e HOME=/tmp)
  run() { docker run --rm --init -v "$PWD":/app -w /app -e NEXT_TELEMETRY_DISABLED=1 "${user[@]}" node:26 "$@"; }
fi

if [ ! -d node_modules ]; then
  echo "check-all: node_modules missing, run npm ci first" >&2
  exit 1
fi
# node_modules installed on another libc (e.g. in an Alpine container) lacks
# node:26's native SWC; next falls back to wasm SWC, which leaves
# next.config.ts as ESM and the build fails with ERR_MODULE_NOT_FOUND.
if ! run node -e 'require("next/dist/build/swc").loadBindings().then((b) => process.exit(b.isWasm ? 1 : 0))'; then
  echo "check-all: node_modules has no native SWC for node:26 (installed in another OS/libc?), run npm ci in node:26" >&2
  exit 1
fi
step "type check"; run npm run --silent lint
step "tests";      run npm test
step "build";      run npm run --silent build
step "helm chart"
if ! command -v helm >/dev/null; then
  echo "check-all: helm not found (CI uses v3.22.1, .github/actions/setup-helm)" >&2
  exit 1
fi
helm lint charts/gamewe-web --strict
helm template gamewe charts/gamewe-web --set secretEnv.ADMIN_SECRET=x --set ingress.enabled=true --set httpRoute.enabled=true --set persistence.enabled=true > /dev/null
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
helm package charts/gamewe-web --destination "$tmp" > /dev/null
printf '\ncheck-all: ok\n'
