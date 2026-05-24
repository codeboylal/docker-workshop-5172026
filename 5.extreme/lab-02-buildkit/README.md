# Extreme Lab 02 — BuildKit Mastery
### Level: Extreme | Time: ~60 min | For: Developers & DevOps Engineers

> **The mind-blowing part**: Most engineers use `FROM node:20` and `RUN npm install` and call it a day. This lab shows 5 levels of optimization that take a 1.1 GB image to under 120 MB, slash rebuild time by 10×, eliminate credential leaks that bake into image history, harden against container escapes, and build for Raspberry Pi from your laptop — all without changing a single line of application code.

---

## What You'll Learn
- **Layer ordering**: why `COPY package.json` before `COPY .` matters
- **Multi-stage builds**: build tools never reach the production image
- **BuildKit cache mounts**: `--mount=type=cache` — npm installs that take 2s
- **Build secrets**: pass API tokens/credentials without baking them into layers
- **Distroless images**: no shell, no package manager, near-zero CVEs
- **Multi-platform builds**: build linux/arm64 from an x86_64 machine

---

## The 6 Dockerfiles

| File | Technique | Size | Rebuild time |
|------|-----------|------|--------------|
| `Dockerfile.1-naive` | Nothing — base Debian, root user | ~1.1 GB | ~120s |
| `Dockerfile.2-multistage` | Alpine + multi-stage + non-root | ~170 MB | ~30s |
| `Dockerfile.3-cache-mounts` | + `--mount=type=cache` for npm | ~170 MB | **~3s** |
| `Dockerfile.4-build-secrets` | + `--mount=type=secret` for tokens | ~170 MB | ~3s |
| `Dockerfile.5-distroless` | + distroless final stage | ~120 MB | ~3s |
| `Dockerfile.6-multiarch` | + multi-platform (amd64 + arm64) | ~120 MB | varies |

---

## Quick Start — See All Builds

```bash
./build.sh all
```

This builds all 4 main variants and prints the size comparison.

Or step by step:
```bash
./build.sh naive
./build.sh multistage
./build.sh cached     # builds twice — shows cache speedup
./build.sh distroless
./build.sh compare    # just print size table
```

---

## Level 1: The Problem With Naive

```bash
docker build -f Dockerfile.1-naive -t app:naive ./app
docker image ls app:naive
```

```
REPOSITORY  TAG    IMAGE ID   CREATED        SIZE
app         naive  ...        5 seconds ago  1.1GB
```

Problems baked in:
```bash
# Runs as root
docker run --rm app:naive whoami
# root  ← ✗

# Full Debian OS inside
docker run --rm app:naive sh -c "dpkg --list | wc -l"
# 418 packages ← ✗ (each one is a potential CVE)

# Build tools in production
docker run --rm app:naive sh -c "which gcc make python3"
# /usr/bin/gcc /usr/bin/make /usr/bin/python3 ← ✗ (attacker's toolkit)
```

---

## Level 2: Multi-stage + Alpine

```bash
docker build -f Dockerfile.2-multistage -t app:multistage ./app
docker image ls app:multistage
# SIZE: ~170 MB — 85% smaller
```

Why layer ordering matters:
```dockerfile
# WRONG — code change busts the npm cache
COPY . .
RUN npm install

# CORRECT — package.json rarely changes; npm cached in its own layer
COPY package.json package-lock.json* .
RUN npm ci --only=production
COPY server.js .   ← code changes only invalidate from here
```

---

## Level 3: BuildKit Cache Mounts (10× faster CI)

```bash
# First build
DOCKER_BUILDKIT=1 docker build -f Dockerfile.3-cache-mounts -t app:cached ./app
# npm install: ~25 seconds

# Change one line in server.js
echo '// change' >> ./app/server.js

# Rebuild — npm hits the host cache, not the internet
DOCKER_BUILDKIT=1 docker build -f Dockerfile.3-cache-mounts -t app:cached ./app
# npm install: ~2 seconds  ← 12x faster
```

How it works:
```dockerfile
RUN --mount=type=cache,target=/root/.npm,id=node-modules \
    npm ci --only=production
```

- `target=/root/.npm` — npm's cache directory
- `id=node-modules` — cache key, shared across builds
- NOT stored in the image — it's a host-side build cache
- `docker builder prune` to clear it

**In CI**: Add `--cache-from` / `--cache-to` to share the cache between pipeline runs.

---

## Level 4: Build Secrets (no more tokens in layer history)

The dangerous pattern (token baked into history forever):
```dockerfile
ENV NPM_TOKEN=my-secret-token-abc123        ← visible in docker inspect
RUN npm config set _authToken $NPM_TOKEN    ← visible in docker history
```

Even `RUN unset NPM_TOKEN` doesn't help — the value is in the previous layer.

The safe pattern:
```bash
echo "my-private-npm-token" > /tmp/npm_token.txt

DOCKER_BUILDKIT=1 docker build \
  --secret id=npm_token,src=/tmp/npm_token.txt \
  -f Dockerfile.4-build-secrets \
  -t app:secrets ./app
```

```dockerfile
RUN --mount=type=secret,id=npm_token \
    NPM_TOKEN=$(cat /run/secrets/npm_token) \
    npm ci
# Secret file is gone after this RUN — never written to the layer
```

Verify the secret is NOT in the image:
```bash
docker history app:secrets
# No token in any layer

docker inspect app:secrets | grep -i token
# (empty)

# Compare with naive approach
docker build --build-arg NPM_TOKEN=secret123 -t bad-image .
docker history bad-image
# secret123 visible in args!
```

---

## Level 5: Distroless (minimum viable container)

```bash
DOCKER_BUILDKIT=1 docker build -f Dockerfile.5-distroless -t app:distroless ./app
```

```bash
# Try to exec in (you'll fail — there's no shell)
docker run --rm -it app:distroless sh
# OCI runtime exec failed: exec failed: unable to start container process: exec: "sh": executable file not found

docker run --rm -it app:distroless /bin/bash
# same error

# The app still works fine
docker run --rm -p 3000:3000 app:distroless &
curl localhost:3000
```

Why security teams love distroless:
```bash
# With Trivy scanner
docker run --rm aquasec/trivy image app:naive      | grep -c "HIGH\|CRITICAL"
# 30+ vulnerabilities

docker run --rm aquasec/trivy image app:distroless | grep -c "HIGH\|CRITICAL"
# 0-3 vulnerabilities

# If an attacker gets code execution in distroless:
# - No /bin/sh to spawn a reverse shell
# - No curl/wget to exfiltrate data
# - No ls/cat to explore the filesystem
# - No apt/apk to install tools
# Dead end for most attack paths.
```

For debugging in production, use the debug variant:
```dockerfile
FROM gcr.io/distroless/nodejs20-debian12:debug  ← includes busybox
```

---

## Level 6: Multi-Platform Builds

```bash
# Set up a builder that supports multiple platforms
docker buildx create --use --name multiarch-builder
docker buildx inspect --bootstrap
# Shows: linux/amd64, linux/arm64, linux/arm/v7, linux/386 ...

# Build for both amd64 AND arm64 simultaneously
# (Requires a registry to push the manifest list)
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --file Dockerfile.6-multiarch \
  --tag yourdockerid/app:latest \
  --push \
  ./app

# Inspect the multi-arch manifest
docker buildx imagetools inspect yourdockerid/app:latest
```

Output:
```
Name: yourdockerid/app:latest
MediaType: application/vnd.oci.image.index.v1+json
Digest: sha256:...

Manifests:
  Name:        yourdockerid/app:latest@sha256:abc...
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    linux/amd64

  Name:        yourdockerid/app:latest@sha256:def...
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    linux/arm64
```

Now `docker pull yourdockerid/app:latest` on a Raspberry Pi 4 **automatically** pulls the arm64 variant. Same image tag, right binary, no manual intervention.

---

## Inspect Layer Cache

```bash
# See how BuildKit thinks about layers
DOCKER_BUILDKIT=1 docker build \
  --progress=plain \
  -f Dockerfile.3-cache-mounts \
  -t app:cached ./app 2>&1 | grep -E "CACHED|RUN|COPY"

# CACHED: layer was reused
# RUN:    layer was executed (cache miss)
```

---

## BuildKit Feature Summary

| Feature | Syntax | Use For |
|---|---|---|
| Cache mount | `--mount=type=cache,target=<dir>` | npm/pip/maven package caches |
| Secret mount | `--mount=type=secret,id=<name>` | API tokens, private registry credentials |
| SSH mount | `--mount=type=ssh` | Private git repos via SSH |
| tmpfs mount | `--mount=type=tmpfs,target=<dir>` | Sensitive scratch space (no disk write) |
| Multi-platform | `--platform linux/amd64,linux/arm64` | Universal images |
| Inline cache | `--cache-to type=inline` | CI/CD layer caching |

---

## Final Comparison

```bash
./build.sh compare
```

```
IMAGE                     SIZE
─────────────────────────── ──────────
app:naive                    1.1 GiB
app:multistage               167 MiB
app:cached                   167 MiB   ← same size, 10× faster to rebuild
app:distroless               119 MiB   ← smallest + most secure
```

Going from 1.1 GB → 119 MB is an **89% reduction**.  
Rebuilds going from 120s → 3s is a **97% improvement**.  
CVEs going from 30+ → near 0 is the difference between passing and failing a security audit.

None of this required changing the application code.
