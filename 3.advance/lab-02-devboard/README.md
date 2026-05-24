# Lab: TaskFlow — Advanced Multi-Service Stack
### Level: Advance+ | Time: ~75 min

---

## What You'll Learn
- 7-service Docker Compose with 3 isolated networks
- **Redis caching** with hit/miss visibility in real-time
- **Kong API Gateway** in DB-less (declarative) mode — rate limiting, CORS, request tracing
- **PostgreSQL** with schema init on first run
- **Dozzle** — zero-config container log monitoring
- Multi-stage builds for both frontend and backend
- Network topology: DB completely isolated, 3-tier network architecture

---

## Architecture

```
                         ┌─────────────────────────────────────┐
  Browser :80 ──────────▶│  proxy (nginx)   taskflow_proxy     │
                         └──────────┬──────────────────────────┘
                              frontend_net
                    ┌─────────────┴───────────────────┐
                    ▼                                  ▼
           ┌──────────────┐                  ┌─────────────────────┐
           │  frontend    │                  │  kong (API gateway) │
           │  React/nginx │                  │  taskflow_kong :8001│
           └──────────────┘                  └──────────┬──────────┘
                                                  gateway_net
                                                          │
                                               ┌──────────▼──────────┐
                                               │  backend (Express)  │
                                               │  taskflow_backend   │
                                               └──────┬─────────┬────┘
                                                 backend_net    │
                                          ┌──────────┘          └────────┐
                                          ▼                              ▼
                                 ┌──────────────┐             ┌──────────────────┐
                                 │  db          │             │  cache (Redis)   │
                                 │  PostgreSQL  │             │  taskflow_cache  │
                                 └──────────────┘             └──────────────────┘

  Monitor (separate port):
  Browser :8888 ────────▶  Dozzle (live logs for all containers)
```

**3 networks, 3 tiers:**
| Network | Services | Purpose |
|---|---|---|
| `backend_net` | db, cache, backend | Database tier — not reachable from internet |
| `gateway_net` | backend, kong | API gateway tier — Kong mediates all API traffic |
| `frontend_net` | kong, frontend, proxy | Public-facing — only proxy has host ports |

---

## Quick Start

```bash
# Step 1: create .env
cp .env.example .env

# Step 2: build and start all 7 services
docker compose up -d --build

# Step 3: watch startup (Kong takes ~20s)
docker compose ps
docker compose logs -f

# Step 4: open the app
# http://localhost      ← TaskFlow kanban board
# http://localhost:8888 ← Dozzle log monitor
# http://localhost:8001 ← Kong Admin API
```

---

## Seeing Redis Caching in Action

The API layer caches `GET /api/tasks` in Redis for **30 seconds**.

```bash
# First request — cache MISS (reads from PostgreSQL)
curl -si http://localhost/api/tasks | grep -E "X-Cache|HTTP"
# HTTP/1.1 200 OK
# X-Cache: MISS

# Second request (within 30s) — cache HIT (reads from Redis, ~1ms)
curl -si http://localhost/api/tasks | grep -E "X-Cache|HTTP"
# X-Cache: HIT

# Any write (POST/PUT/DELETE) invalidates the cache
curl -X POST http://localhost/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test cache invalidation","priority":"high"}'

# Next GET is a MISS again (cache was busted)
curl -si http://localhost/api/tasks | grep X-Cache
# X-Cache: MISS
```

Watch the cache stats update live:
```bash
curl http://localhost/api/stats | python3 -m json.tool
# {
#   "cache": {
#     "hits": 5,
#     "misses": 3,
#     "total": 8,
#     "hit_rate": "62.5%",
#     "ttl_seconds": 30
#   }
# }
```

---

## Kong API Gateway

Kong adds to every API response:
- `RateLimit-Remaining` — requests left this minute (limit: 60)
- `X-Kong-Request-ID` — unique trace ID for each request
- `X-Kong-Upstream-Latency` — time Kong spent waiting for backend

```bash
# See Kong headers
curl -si http://localhost/api/tasks | grep -i "kong\|ratelimit"
# RateLimit-Limit-Minute: 60
# RateLimit-Remaining-Minute: 58
# X-Kong-Request-ID: f47ac10b-58cc-4372-a567-0e02b2c3d479
# X-Kong-Upstream-Latency: 12

# Kong Admin API — inspect your config
curl http://localhost:8001/services
curl http://localhost:8001/routes
curl http://localhost:8001/plugins

# Hit the rate limit (60 requests/minute)
for i in {1..65}; do
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost/api/tasks)
  echo "Request $i: HTTP $STATUS"
done
# After 60: HTTP 429 (Too Many Requests)
```

---

## Dozzle — Live Log Monitoring

Open **http://localhost:8888** — you get a real-time log dashboard for all 7 containers. No config, no setup.

Features:
- Stream logs from individual containers
- Search/filter log lines
- See all services side by side

Try this: open Dozzle, then run API requests in another terminal — watch logs flow in real time.

---

## Network Isolation

```bash
# Can the proxy reach the database directly? NO.
docker compose exec proxy sh -c "nc -zv db 5432 2>&1"
# nc: getaddrinfo for host "db" port 5432: Name does not resolve
# ✅ proxy is on frontend_net only — db is on backend_net

# Can the backend reach the database? YES.
docker compose exec backend sh -c "nc -zv db 5432 2>&1"
# Connection to db 5432 port [tcp/postgresql] succeeded!
# ✅ backend is on both backend_net and gateway_net

# Can Kong reach the database? NO.
docker compose exec kong sh -c "nc -zv db 5432 2>&1"
# nc: getaddrinfo for host "db" port 5432: Name does not resolve
# ✅ Kong only knows about the backend, not the DB
```

---

## Useful Commands

```bash
# Shell into any container
docker compose exec backend sh
docker compose exec db psql -U taskflow -d taskflow
docker compose exec cache redis-cli

# Direct Redis inspection
docker compose exec cache redis-cli KEYS "*"
docker compose exec cache redis-cli TTL "tasks:all"
docker compose exec cache redis-cli GET "tasks:all"

# PostgreSQL queries
docker compose exec db psql -U taskflow -d taskflow -c "SELECT * FROM tasks;"
docker compose exec db psql -U taskflow -d taskflow -c "SELECT status, COUNT(*) FROM tasks GROUP BY status;"

# Watch cache in real time
watch -n2 'docker compose exec -T cache redis-cli get tasks:all | python3 -c "import sys,json; d=sys.stdin.read().strip(); print(json.dumps(json.loads(d), indent=2) if d else \"(empty)\")"'
```

---

## Full CRUD via curl

```bash
BASE="http://localhost/api"

# List all tasks
curl "$BASE/tasks" | python3 -m json.tool

# Create a task
curl -X POST "$BASE/tasks" \
  -H "Content-Type: application/json" \
  -d '{"title":"Deploy to production","description":"Push v2.0 to prod cluster","priority":"high"}'

# Move task to in-progress (replace 1 with actual ID)
curl -X PUT "$BASE/tasks/1" \
  -H "Content-Type: application/json" \
  -d '{"status":"in-progress"}'

# Mark done
curl -X PUT "$BASE/tasks/1" \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'

# Delete task
curl -X DELETE "$BASE/tasks/1"

# Health check (shows DB + Redis status)
curl "$BASE/health" | python3 -m json.tool

# Cache stats
curl "$BASE/stats" | python3 -m json.tool
```

---

## Tear Down

```bash
docker compose down              # stop containers + remove networks
docker compose down -v           # also remove PostgreSQL volume (data gone!)
docker compose down -v --rmi all # also remove built images
```

---

## What's Different vs Retro Board

| | Retro Board | TaskFlow DevBoard |
|---|---|---|
| Database | MongoDB (NoSQL) | **PostgreSQL** (relational, schema-enforced) |
| Caching | None | **Redis** (30s TTL, X-Cache headers, stats) |
| API Gateway | None | **Kong** (rate limiting, tracing, CORS) |
| Monitoring | None | **Dozzle** (live log dashboard for all containers) |
| Networks | 2 | **3** (backend / gateway / frontend) |
| Services | 4 | **7** |
