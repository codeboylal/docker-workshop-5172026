# Advance Lab — Retro Board (MERN Stack)
### Level: Advance | Time: ~60 min

---

## What You'll Learn
- Production-grade `docker-compose.yml` with 4 services
- Health checks with `condition: service_healthy`
- Multi-network isolation (database not reachable from the internet)
- Multi-stage builds for both frontend and backend
- Non-root users in containers
- Nginx as a reverse proxy routing traffic between services
- Named volumes for data persistence
- Graceful shutdown with SIGTERM

---

## The App — Retro Board

A team retrospective board with three columns:
- ✅ **Went Well** — things the team did great
- ⚠️ **Needs Improvement** — things to work on
- 🎯 **Action Items** — concrete next steps

Cards persist in MongoDB across restarts. Simple CRUD: add, view, delete.

---

## Architecture

```
                    ┌─────────────────┐
    Browser         │  proxy (nginx)  │  ← ONLY service with a public port
    :80  ──────────▶│  retroboard_    │
                    │  proxy          │
                    └────────┬────────┘
                    frontend_net
              ┌─────────────┴──────────────┐
              ▼                            ▼
    ┌──────────────────┐        ┌──────────────────┐
    │  web (nginx)     │        │  api (Express)   │
    │  retroboard_web  │        │  retroboard_api  │
    │  React build     │        │  :5000           │
    └──────────────────┘        └────────┬─────────┘
                                backend_net
                                         ▼
                               ┌──────────────────┐
                               │  db (MongoDB)    │
                               │  retroboard_db   │
                               │  :27017          │
                               └──────────────────┘
```

**Network isolation:**
- `db` is on `backend_net` only — **not reachable from the internet**
- `proxy` is on `frontend_net` only — can't reach `db` even accidentally
- `api` is on both networks — bridges the gap legitimately

---

## Quick Start

### Step 1 — Set up environment variables

```bash
cp .env.example .env
```
> Edit `.env` if you want different credentials (optional for workshop).

The `.env` file:
```
MONGO_USER=admin
MONGO_PASS=changeme123
MONGO_DB=retroboard
APP_PORT=80
```

### Step 2 — Build and start everything

```bash
docker compose up -d --build
```
| Part | Meaning |
|------|---------|
| `docker compose up` | Create and start all 4 services |
| `-d` | Detached (background) |
| `--build` | Force rebuild images (use this after changing code) |

This will:
1. Build the `api` image (2-stage: Node deps → production)
2. Build the `web` image (2-stage: Vite build → nginx)
3. Pull `mongo:7` and `nginx:alpine` from Docker Hub
4. Create 2 networks (`retroboard_backend`, `retroboard_frontend`)
5. Create 1 named volume (`retroboard_mongo_data`)
6. Start services in dependency order: `db` → `api` → `web` → `proxy`

### Step 3 — Watch it come up

```bash
docker compose ps
```
Wait until all 4 services show `healthy` or `running`:
```
NAME                 IMAGE              STATUS
retroboard_db        mongo:7            Up (healthy)
retroboard_api       retroboard-api     Up (healthy)
retroboard_web       retroboard-web     Up
retroboard_proxy     nginx:alpine       Up
```

```bash
# Or follow startup logs in real time
docker compose logs -f
```

Open → **http://localhost** (or http://localhost:PORT if you changed APP_PORT)

---

## Understanding Health Checks

```yaml
healthcheck:
  test: ["CMD", "mongosh", "--eval", "db.adminCommand('ping')", "--quiet"]
  interval: 10s       # Check every 10 seconds
  timeout: 5s         # Fail if no response in 5 seconds
  retries: 5          # 5 failures in a row = unhealthy
  start_period: 20s   # Wait 20s before first check (startup grace period)
```

Check health status:
```bash
docker inspect retroboard_db --format '{{.State.Health.Status}}'
# healthy

docker inspect retroboard_db --format '{{json .State.Health.Log}}' | python3 -m json.tool
# Shows last 5 health check results with timestamps
```

---

## Useful Workshop Commands

### Follow logs for each service

```bash
docker compose logs -f db       # MongoDB logs
docker compose logs -f api      # Express API logs
docker compose logs -f web      # nginx frontend logs
docker compose logs -f proxy    # nginx proxy logs
```

### Shell into any container

```bash
# Express API container
docker compose exec api sh

# MongoDB shell
docker compose exec db mongosh -u ${MONGO_USER} -p ${MONGO_PASS} --authenticationDatabase admin

# Nginx proxy
docker compose exec proxy sh
```

### Test the API directly (bypass the frontend)

```bash
# Get all cards
curl http://localhost/api/cards

# Add a card
curl -X POST http://localhost/api/cards \
  -H "Content-Type: application/json" \
  -d '{"content": "Docker Compose is awesome!", "category": "went-well"}'

# Health check
curl http://localhost/api/health
```

### Verify network isolation

```bash
# From the PROXY container — try to reach the database
docker compose exec proxy sh -c "nc -zv db 27017"
# nc: getaddrinfo for host "db" port 27017: Name does not resolve
# ✅ proxy cannot reach db (different network) — isolation works!

# From the API container — try to reach MongoDB
docker compose exec api sh -c "nc -zv db 27017"
# Connection to db 27017 port [tcp/*] succeeded!
# ✅ api CAN reach db — they share backend_net
```

### Inspect networks

```bash
docker network ls
# Shows retroboard_backend and retroboard_frontend

docker network inspect retroboard_backend
# Lists connected containers and their IPs

docker network inspect retroboard_frontend
```

### Inspect the volume

```bash
docker volume ls
docker volume inspect retroboard_mongo_data
```

### Check image sizes (multi-stage results)

```bash
docker images | grep retroboard
# retroboard-api-api    ...    ~120MB   (no devDependencies, non-root)
# retroboard-web-web    ...    ~45MB    (just nginx + built React files)
```

---

## Tearing Down

```bash
# Stop and remove containers + networks (keeps the MongoDB volume!)
docker compose down

# Also remove the MongoDB data volume (fresh start)
docker compose down -v

# Also remove the built images
docker compose down -v --rmi all
```

---

## Production Best Practices Used in This Lab

| Practice | Where | Why |
|----------|-------|-----|
| Multi-stage builds | frontend/, backend/ Dockerfile | Smaller images, no build tools in prod |
| Non-root user | backend/Dockerfile | Limit blast radius of a breach |
| Health checks | docker-compose.yml (all services) | Ensures proper startup order |
| `depends_on: condition: service_healthy` | api, web, proxy | api waits for MongoDB to be truly ready |
| Named volumes | docker-compose.yml | Data persists across container restarts |
| Network isolation | Two separate networks | DB unreachable from proxy/internet |
| `.env` file | project root | Secrets out of compose file and git |
| Read-only volume mounts | nginx.conf mounted `:ro` | Config can't be modified from inside |
| `SIGTERM` handler | backend/src/index.js | Graceful shutdown, no data corruption |
| `npm ci` | both Dockerfiles | Reproducible builds from lock file |
| `restart: unless-stopped` | all services | Auto-recovery from crashes |
