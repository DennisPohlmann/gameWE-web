#!/bin/sh
# Puts the sharp build (the map pictures of the banners, src/lib/map-images.ts)
# for another Linux CPU into a standalone server, in place of the build
# machine's: tools/sharp-target.sh <server dir> <amd64|arm64|riscv64> <libc>...
# (libc: glibc and/or musl). The packages come from package-lock.json, so npm
# checks their hashes. Where sharp has no build (musl on riscv64), its
# WebAssembly build @img/sharp-wasm32 goes in, sharp's own fallback.
set -eu
dir=$1 arch=$2
shift 2
case $arch in
  amd64) cpu=x64 ;;
  arm64 | riscv64) cpu=$arch ;;
  *) echo "sharp-target: unknown ARCH $arch (amd64, arm64 or riscv64)" >&2; exit 1 ;;
esac
[ -d "$dir/node_modules/sharp" ] || { echo "sharp-target: no sharp in $dir" >&2; exit 1; }
# older npm ignores --os/--cpu/--libc and would install the build machine's sharp
[ "$(npm config get libc)" != undefined ] || { echo "sharp-target: npm $(npm -v) has no --libc, needs npm 10 or newer" >&2; exit 1; }

rm -rf "$dir"/node_modules/@img/sharp-linux* "$dir"/node_modules/@img/sharp-libvips-*
mkdir -p "$dir"/node_modules/@img
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp package.json package-lock.json "$tmp"/
npmci() { npm ci --prefix "$tmp" --omit=dev --ignore-scripts --no-audit --no-fund --os=linux "$@" >&2; }
wasm=
for libc in "$@"; do
  npmci --cpu="$cpu" --libc="$libc"
  plat=linux; [ "$libc" = musl ] && plat=linuxmusl
  [ -d "$tmp/node_modules/@img/sharp-$plat-$cpu" ] || wasm=1
  for p in "$tmp"/node_modules/@img/sharp-linux* "$tmp"/node_modules/@img/sharp-libvips-linux*; do
    [ -d "$p" ] && cp -R "$p" "$dir"/node_modules/@img/
  done
  rm -rf "$tmp"/node_modules
done
if [ -n "$wasm" ]; then
  # on Linux only sharp-webcontainers-wasm32 (cpu wasm32) pulls it in
  npmci --cpu=wasm32
  cp -R "$tmp"/node_modules/@img/sharp-wasm32 "$dir"/node_modules/@img/
  [ -d "$dir"/node_modules/@emnapi/runtime ] || { mkdir -p "$dir"/node_modules/@emnapi && cp -R "$tmp"/node_modules/@emnapi/runtime "$dir"/node_modules/@emnapi/; }
  [ -d "$dir"/node_modules/tslib ] || cp -R "$tmp"/node_modules/tslib "$dir"/node_modules/
fi
ls "$dir"/node_modules/@img
