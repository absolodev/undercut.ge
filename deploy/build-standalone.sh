#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

STANDALONE_DIR="$ROOT_DIR/apps/web/.next/standalone"

echo "==> Cleaning previous standalone build..."
rm -rf "$STANDALONE_DIR"

echo "==> Generating Prisma client (native + debian-openssl-3.0.x)..."
pnpm --filter @pitwall/db db:generate

echo "==> Building workspace packages required by web..."
pnpm --filter @pitwall/socket-client build
pnpm --filter @pitwall/stores build

echo "==> Building Next.js standalone app..."
SKIP_TS_BUILD=1 pnpm --filter web build

echo "==> Copying static and public assets into standalone bundle..."
mkdir -p "$STANDALONE_DIR/apps/web/.next"
rm -rf "$STANDALONE_DIR/apps/web/.next/static" "$STANDALONE_DIR/apps/web/public"
cp -R "$ROOT_DIR/apps/web/.next/static" "$STANDALONE_DIR/apps/web/.next/static"
cp -R "$ROOT_DIR/apps/web/public" "$STANDALONE_DIR/apps/web/public"

echo "==> Packaging @prisma/client and Linux Prisma engine (debian-openssl-3.0.x)..."
ENGINE_NAME="libquery_engine-debian-openssl-3.0.x.so.node"
PRISMA_CLIENT_INDEX="$(find "$ROOT_DIR/node_modules/.pnpm" -path "*/@prisma+client@*/node_modules/.prisma/client/index.js" -print -quit || true)"
if [[ -z "$PRISMA_CLIENT_INDEX" ]]; then
  echo "ERROR: Could not locate generated .prisma/client/index.js in node_modules/.pnpm" >&2
  exit 1
fi

PRISMA_PNPM_NODE_MODULES="$(dirname "$(dirname "$(dirname "$PRISMA_CLIENT_INDEX")")")"
PRISMA_PNPM_PKG="$(basename "$(dirname "$PRISMA_PNPM_NODE_MODULES")")"

for TARGET_NM in \
  "$STANDALONE_DIR/node_modules" \
  "$STANDALONE_DIR/node_modules/.pnpm/$PRISMA_PNPM_PKG/node_modules"
do
  mkdir -p "$TARGET_NM"
  rm -rf "$TARGET_NM/@prisma" "$TARGET_NM/.prisma"
  cp -RL "$PRISMA_PNPM_NODE_MODULES/@prisma" "$TARGET_NM/@prisma"
  cp -RL "$PRISMA_PNPM_NODE_MODULES/.prisma" "$TARGET_NM/.prisma"
done

find "$STANDALONE_DIR" -name "libquery_engine-darwin-*.dylib.node" -delete

if [[ ! -f "$STANDALONE_DIR/node_modules/.prisma/client/$ENGINE_NAME" ]]; then
  echo "ERROR: Missing $STANDALONE_DIR/node_modules/.prisma/client/$ENGINE_NAME" >&2
  exit 1
fi
if [[ ! -f "$STANDALONE_DIR/node_modules/@prisma/client/index.js" ]]; then
  echo "ERROR: Missing $STANDALONE_DIR/node_modules/@prisma/client/index.js" >&2
  exit 1
fi

echo "==> Bundling sync-latest script..."
ESBUILD_BIN=""
if [[ -x "$ROOT_DIR/node_modules/.pnpm/node_modules/.bin/esbuild" ]]; then
  ESBUILD_BIN="$ROOT_DIR/node_modules/.pnpm/node_modules/.bin/esbuild"
elif command -v esbuild >/dev/null 2>&1; then
  ESBUILD_BIN="$(command -v esbuild)"
else
  ESBUILD_BIN="$(find "$ROOT_DIR/node_modules/.pnpm" -path "*/bin/esbuild" -type f -print -quit 2>/dev/null || true)"
fi

if [[ -z "$ESBUILD_BIN" ]]; then
  echo "ERROR: esbuild binary not found" >&2
  exit 1
fi

mkdir -p "$STANDALONE_DIR/packages/db/dist" "$STANDALONE_DIR/packages/data/current"
"$ESBUILD_BIN" "$ROOT_DIR/packages/db/prisma/sync-latest.ts" \
  --bundle \
  --platform=node \
  --target=node22 \
  --format=cjs \
  --external:@prisma/client \
  --outfile="$STANDALONE_DIR/packages/db/dist/sync-latest.cjs"

cp -f "$ROOT_DIR/packages/data/current/constructors.json" \
  "$STANDALONE_DIR/packages/data/current/constructors.json"

NODE_PATH="$STANDALONE_DIR/node_modules" node -e "require('@prisma/client'); console.log('standalone prisma resolve ok')"

echo "==> Standalone bundle ready: $(du -sh "$STANDALONE_DIR" | cut -f1)"
