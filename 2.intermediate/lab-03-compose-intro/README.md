# Lab 03 — Docker Compose Introduction
### Level: Intermediate | Time: ~20 min

---

## What You'll Learn
- What Docker Compose is and when to use it
- `docker compose` core commands (up, down, ps, logs, exec)
- Services, networks, and volumes in a Compose file
- How Docker's internal DNS lets containers talk to each other

---

## What Is Docker Compose?

Running one container with `docker run` is fine. Running five with the right ports, networks, volumes, environment variables, and startup order — that's painful.

**Docker Compose** lets you describe your entire app stack in one `docker-compose.yml` file and manage it with one command.

```
docker run nginx -d -p 8080:80 -v ./html:/usr/share... --network workshop-net
docker run redis -d -p 6379:6379 --network workshop-net -v redis-data:/data

# vs.

docker compose up -d   ← does both, plus networks, volumes, everything
```

---

## Files in This Lab

```
lab-03-compose-intro/
├── docker-compose.yml   ← The stack definition
└── html/
    └── index.html       ← Static site served by nginx
```

---

## Step 1 — Start the Stack

```bash
docker compose up -d
```
| Part | Meaning |
|------|---------|
| `docker compose up` | Create and start all services defined in docker-compose.yml |
| `-d` | Detached — run in the background |

Output:
```
[+] Running 4/4
 ✔ Network workshop_network     Created
 ✔ Volume  workshop_redis_data  Created
 ✔ Container compose_cache      Started
 ✔ Container compose_web        Started
```

Docker automatically:
1. Created the `workshop_network`
2. Created the `workshop_redis_data` volume
3. Started `cache` first (because `web` depends on it)
4. Started `web`

Open → **http://localhost:8080**

---

## Step 2 — List Running Services

```bash
docker compose ps
```
```
NAME             IMAGE          COMMAND                  SERVICE   CREATED   STATUS       PORTS
compose_cache    redis:7-alpine "docker-entrypoint.s…"   cache     5s ago    Up 4s        0.0.0.0:6379->6379/tcp
compose_web      nginx:alpine   "/docker-entrypoint.…"   web       5s ago    Up 4s        0.0.0.0:8080->80/tcp
```

---

## Step 3 — Follow Logs

```bash
# Logs from ALL services (mixed, prefixed by service name)
docker compose logs -f

# Logs from one service only
docker compose logs -f web
docker compose logs -f cache
```
> `-f` = follow (stream live). Press Ctrl+C to stop.

---

## Step 4 — Service Discovery (Containers Talking to Each Other)

Docker Compose puts all services on the same network. Each service is reachable by its **service name** as a hostname.

```bash
# Open a shell inside the web container
docker compose exec web sh
```

Now from inside `web`, ping `cache` by its service name:
```sh
# Install ping (Alpine doesn't have it by default)
apk add --no-cache iputils

# Ping the cache container by service name
ping -c 3 cache
# PING cache (172.20.0.2): 56 data bytes
# 64 bytes from 172.20.0.2: icmp_seq=0 ttl=64 time=0.082 ms

exit
```

Docker's internal DNS resolved `cache` → IP automatically. No manual IP config needed.

---

## Step 5 — Interact with Redis Directly

```bash
# Open redis-cli inside the cache container
docker compose exec cache redis-cli
```
```redis
127.0.0.1:6379> ping
PONG

127.0.0.1:6379> set workshop "Docker is awesome"
OK

127.0.0.1:6379> get workshop
"Docker is awesome"

127.0.0.1:6379> keys *
1) "workshop"

127.0.0.1:6379> exit
```

---

## Step 6 — Stop Without Removing

```bash
docker compose stop
```
> Stops containers but **keeps** them (and their data). Like parking a car.

```bash
docker compose start
```
> Starts stopped containers again.

---

## Step 7 — Scale a Service (Run Multiple Instances)

```bash
# Run 3 instances of the web service
docker compose up -d --scale web=3
```

> ⚠ This will fail if you have `container_name` set (can't have 3 containers with the same name).
> Remove `container_name: compose_web` from the compose file first to try this.

```bash
docker compose ps
# You'll see web-1, web-2, web-3
```

```bash
# Scale back down to 1
docker compose up -d --scale web=1
```

---

## Step 8 — Tear Down the Stack

```bash
# Stop and remove containers + networks (keeps volumes!)
docker compose down
```
> The `redis-data` volume survives. If you `docker compose up` again, Redis has its data.

```bash
# Stop + remove containers + networks + volumes
docker compose down -v
```
> `-v` = also removes named volumes. Redis data is gone.

```bash
# Also remove images built by Compose
docker compose down --rmi all
```

---

## Step 9 — Other Useful Compose Commands

```bash
# Rebuild images without using cache
docker compose build --no-cache

# Pull latest versions of all images
docker compose pull

# Show resource usage
docker compose top

# Validate compose file syntax
docker compose config

# Run a one-off command in a new container (not the running one)
docker compose run --rm web sh

# Restart a single service
docker compose restart web
```

---

## Network Anatomy

```
┌─────────────────────────── workshop_network (bridge) ────────────────────────┐
│                                                                               │
│   ┌───────────────────┐           ┌───────────────────┐                      │
│   │    web (nginx)    │ ────DNS──▶│   cache (redis)   │                      │
│   │  172.20.0.3       │   "cache" │  172.20.0.2       │                      │
│   └─────────┬─────────┘           └───────────────────┘                      │
│             │                                                                 │
└─────────────┼─────────────────────────────────────────────────────────────── ┘
              │ port 8080
         ┌────┴────┐
         │  HOST   │  (your laptop)
         └─────────┘
```

---

**→ Advance: Production-grade 3-tier app with Docker Compose (MERN Stack)**
