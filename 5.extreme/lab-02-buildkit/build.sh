#!/usr/bin/env bash
# ── BuildKit Lab: Image Size Comparison Script ────────────────────────────
# Builds all Dockerfiles and shows the size progression.
# Run from the lab-02-buildkit directory.
# ─────────────────────────────────────────────────────────────────────────

set -euo pipefail

APP_DIR="./app"

_header() { printf "\n\033[1;35m━━━ %s ━━━\033[0m\n\n" "$1"; }
_ok()     { printf "\033[1;32m✓  %s\033[0m\n" "$1"; }
_info()   { printf "\033[0;36m   %s\033[0m\n" "$1"; }
_time()   { printf "\033[0;33m⏱  Build time: %s\033[0m\n" "$1"; }

# ──────────────────────────────────────────────────────────────────────────
build_naive() {
  _header "Build 1/5 — Naive (no optimization)"
  _info "FROM node:20 (full Debian), no .dockerignore, runs as root"

  START=$(date +%s)
  docker build -f Dockerfile.1-naive -t app:naive "$APP_DIR" --quiet
  END=$(date +%s)

  _ok "Built: app:naive"
  _time "$((END-START))s"
  _info "Image size: $(docker image inspect app:naive --format '{{.Size}}' | numfmt --to=iec-i)"
}

build_multistage() {
  _header "Build 2/5 — Multi-stage + Alpine + non-root"
  _info "Alpine base, layer ordering, production deps only"

  START=$(date +%s)
  docker build -f Dockerfile.2-multistage -t app:multistage "$APP_DIR" --quiet
  END=$(date +%s)

  _ok "Built: app:multistage"
  _time "$((END-START))s"
  _info "Image size: $(docker image inspect app:multistage --format '{{.Size}}' | numfmt --to=iec-i)"
}

build_cache_mounts() {
  _header "Build 3/5 — BuildKit cache mounts (fast rebuilds)"
  _info "First build: same as multistage. Rebuild after code change: near-instant."
  _info "Running TWICE to show cache effect..."

  DOCKER_BUILDKIT=1

  START=$(date +%s)
  DOCKER_BUILDKIT=1 docker build -f Dockerfile.3-cache-mounts -t app:cached "$APP_DIR" --quiet
  END=$(date +%s)
  _info "First build: $((END-START))s"

  # Simulate a code change
  touch "$APP_DIR/server.js"

  START=$(date +%s)
  DOCKER_BUILDKIT=1 docker build -f Dockerfile.3-cache-mounts -t app:cached "$APP_DIR" --quiet
  END=$(date +%s)
  _info "Rebuild after code change (npm from cache): $((END-START))s"

  _ok "Built: app:cached"
  _info "Image size: $(docker image inspect app:cached --format '{{.Size}}' | numfmt --to=iec-i)"
}

build_distroless() {
  _header "Build 4/5 — Distroless (no shell, minimal attack surface)"
  _info "gcr.io/distroless/nodejs20 — only Node.js binary and libs"

  START=$(date +%s)
  DOCKER_BUILDKIT=1 docker build -f Dockerfile.5-distroless -t app:distroless "$APP_DIR" --quiet
  END=$(date +%s)

  _ok "Built: app:distroless"
  _time "$((END-START))s"
  _info "Image size: $(docker image inspect app:distroless --format '{{.Size}}' | numfmt --to=iec-i)"
  _info "Try: docker run --rm app:distroless sh  ← will fail (no shell!)"
}

show_comparison() {
  _header "Image Size Comparison"
  printf "  %-25s %10s\n" "IMAGE" "SIZE"
  printf "  %-25s %10s\n" "─────────────────────────" "──────────"

  for tag in naive multistage cached distroless; do
    SIZE=$(docker image inspect "app:${tag}" --format '{{.Size}}' 2>/dev/null | numfmt --to=iec-i || echo "not built")
    printf "  %-25s %10s\n" "app:${tag}" "$SIZE"
  done

  echo ""
  _info "Summary:"
  _info "  app:naive       = full Node.js Debian image + all deps + runs as root"
  _info "  app:multistage  = Alpine + production deps + non-root"
  _info "  app:cached      = same size as multistage, but MUCH faster to rebuild"
  _info "  app:distroless  = smallest, no shell, passes security audits"
}

show_security_diff() {
  _header "Security Comparison: What's in each image?"

  printf "\n  app:naive — packages:\n"
  docker run --rm app:naive sh -c "dpkg --list | wc -l" 2>/dev/null && echo "  Debian packages" || true

  printf "\n  app:distroless — try to exec:\n"
  docker run --rm app:distroless sh 2>&1 || true

  printf "\n  app:distroless — CVE scan with trivy (if installed):\n"
  if command -v trivy &>/dev/null; then
    trivy image --severity HIGH,CRITICAL app:distroless
  else
    _info "trivy not installed. Install: https://aquasecurity.github.io/trivy"
    _info "Expected: app:naive has dozens of CVEs. app:distroless has near zero."
  fi
}

# Main
case "${1:-all}" in
  naive)      build_naive ;;
  multistage) build_multistage ;;
  cached)     build_cache_mounts ;;
  distroless) build_distroless ;;
  compare)    show_comparison ;;
  security)   show_security_diff ;;
  all)
    build_naive
    build_multistage
    build_cache_mounts
    build_distroless
    show_comparison
    ;;
  *)
    echo "Usage: ./build.sh [naive|multistage|cached|distroless|compare|security|all]"
    ;;
esac
