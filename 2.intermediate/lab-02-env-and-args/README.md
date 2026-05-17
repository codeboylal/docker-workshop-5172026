# Lab 02 — Environment Variables & Build Arguments
### Level: Intermediate | Time: ~20 min

---

## What You'll Learn
- Difference between `ARG` (build-time) and `ENV` (runtime) in Dockerfiles
- How to pass env vars to a running container (`-e`, `--env-file`)
- How to pass build args (`--build-arg`)
- How to inspect env vars inside a container
- The 12-factor app pattern: config through environment

---

## The Core Difference

```
ARG  →  build-time only   →  exists during `docker build`, gone at runtime
ENV  →  build + runtime   →  baked into image, can be overridden at runtime
```

```dockerfile
ARG NODE_VERSION=20          # only usable during build (e.g. in FROM)
FROM node:${NODE_VERSION}

ENV PORT=3000                # default value; can be changed at runtime
```

---

## Step 1 — Build the Image (Default ENV values)

```bash
docker build -t env-demo:v1 .
```

No `--build-arg` flags → `NODE_VERSION=20` default is used.

---

## Step 2 — Build with a Different Node Version (ARG)

```bash
docker build --build-arg NODE_VERSION=18 -t env-demo:node18 .
```
| Part | Meaning |
|------|---------|
| `--build-arg NODE_VERSION=18` | Override the ARG at build time |
| The final image uses Node 18 | ARG affected which base image was pulled |

```bash
# Verify which Node version is in each image
docker run --rm env-demo:v1     node --version   # v20.x.x
docker run --rm env-demo:node18 node --version   # v18.x.x
```
> `--rm` = remove the container automatically when it exits (no cleanup needed).

---

## Step 3 — Run with Default ENV Values

```bash
docker run -d -p 3000:3000 --name env-default env-demo:v1
```

Open → **http://localhost:3000**

You'll see: `APP_NAME=Docker App`, `NODE_ENV=production`, `THEME=#2563eb` (blue)

---

## Step 4 — Override ENV at Runtime with -e

```bash
docker run -d \
  -p 3001:3000 \
  --name env-custom \
  -e APP_NAME="My Workshop App" \
  -e THEME="#16a34a" \
  -e NODE_ENV="staging" \
  env-demo:v1
```
| Part | Meaning |
|------|---------|
| `-e KEY=value` | Set (or override) a single environment variable |
| Multiple `-e` flags | Allowed — set as many as you need |

Open → **http://localhost:3001**

The page is now green, says "My Workshop App", env=staging.
Same image — different behavior, no rebuild.

---

## Step 5 — Use an Env File

```bash
# Copy the example file
cp .env.example .env

# Edit .env to taste (open in editor), then:
docker run -d \
  -p 3002:3000 \
  --name env-file \
  --env-file .env \
  env-demo:v1
```
| Part | Meaning |
|------|---------|
| `--env-file .env` | Load all `KEY=VALUE` lines from a file |
| One file instead of many `-e` flags | Cleaner for many variables |

> **Security:** Never commit `.env` files with secrets to git. Add `.env` to `.gitignore`.

Open → **http://localhost:3002**

---

## Step 6 — Inspect Environment Variables in a Running Container

```bash
# List all env vars in the container
docker exec env-custom env
```
```
NODE_ENV=staging
PORT=3000
APP_NAME=My Workshop App
THEME=#16a34a
VERSION=1.0.0
...
```

```bash
# Get a single variable
docker exec env-custom printenv APP_NAME
```

---

## Step 7 — See ENV Baked into the Image

```bash
docker inspect env-demo:v1 --format '{{json .Config.Env}}'
```
```json
["NODE_ENV=production","PORT=3000","APP_NAME=Docker App","VERSION=1.0.0","THEME=#2563eb"]
```

These are the **defaults** baked into the image. `-e` flags at runtime override them.

---

## Step 8 — ARG is NOT Available at Runtime

```dockerfile
ARG SECRET_KEY=default    # ← This is build-time only
ENV MY_VAR=hello          # ← This persists into the image
```

```bash
docker build --build-arg SECRET_KEY=mysecret -t arg-test .
docker run --rm arg-test printenv SECRET_KEY
# (empty — ARG is gone at runtime)
```

> This is why **ARG is NOT for secrets** — it still shows up in `docker history`!
> Never put real secrets in ARG or ENV. Use Docker Secrets or a vault in production.

---

## Step 9 — Pass Host Environment Variables

```bash
# Set a variable in your shell
export MY_TOKEN=abc123

# Pass it through to the container (no value needed — it reads from host env)
docker run --rm -e MY_TOKEN env-demo:v1 printenv MY_TOKEN
# abc123
```

---

## Clean Up

```bash
docker stop env-default env-custom env-file
docker rm env-default env-custom env-file
docker rmi env-demo:v1 env-demo:node18
```

---

## Summary Table

| Method | Syntax | Scope | Use Case |
|--------|--------|-------|----------|
| `ARG` in Dockerfile | `ARG KEY=default` | Build-time only | Choose base image version |
| `ENV` in Dockerfile | `ENV KEY=default` | Build + Runtime | Set defaults in image |
| `-e` flag | `docker run -e KEY=val` | Runtime only | Override for one container |
| `--env-file` flag | `docker run --env-file .env` | Runtime only | Multiple vars at once |
| Host env passthrough | `docker run -e KEY` | Runtime only | Inherit from shell |

---

**→ Next Lab: Docker Compose — Running Multiple Containers Together**
