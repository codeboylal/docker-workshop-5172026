# Lab 01 — Docker Swarm Orchestration

**Level:** Extreme | **Time:** ~60 min | **Audience:** DevOps & Senior Developers

---

## What Is Docker Swarm?

Docker Swarm turns multiple Docker hosts into a **single cluster** that:

- Runs multiple copies (replicas) of your app automatically
- Restarts failed containers without your intervention (self-healing)
- Updates containers one at a time so users never see downtime (rolling updates)
- Rolls back automatically if a bad deploy is detected
- Stores secrets encrypted — never in environment variables

> The mind-blowing part: everything you think requires Kubernetes? Swarm does it in a fraction of the complexity.

---

## Docker Compose vs Docker Swarm

| Feature | docker compose | Docker Swarm |
|---|---|---|
| Replicas | `--scale` flag | `deploy.replicas:` |
| Self-healing | No | **Yes** |
| Rolling updates | No (all at once) | **Yes** (one replica at a time) |
| Auto rollback | No | **Yes** |
| Secrets | Env vars / files | **Encrypted** (`docker secret`) |
| Multi-host networking | No | **Yes** (overlay) |
| Production use | Dev / single host | **Production clusters** |

---

## Project Structure

```
lab-01-swarm/
├── app/
│   ├── Dockerfile      # Multi-stage Node.js build
│   ├── package.json
│   └── server.js       # Express app — reads secrets, shows hostname
├── stack.yml           # Swarm stack definition (replicas, secrets, network)
├── demo.sh             # Automated demo helper
└── README.md
```

---

## Prerequisites

- Docker installed and running
- Terminal access

---

## Step-by-Step Setup

### Step 1 — Initialize Docker Swarm

```bash
docker swarm init
```

Expected output:
```
Swarm initialized: current node (xxxx) is now a manager.
```

> If you see `This node is already part of a swarm` — you're good, skip this step.

---

### Step 2 — Build the App Image

```bash
docker build -t swarm-demo-app:latest ./app
```

This builds a Node.js Express app that:
- Serves a web UI showing which container handled your request
- Reads a Docker Secret from `/run/secrets/api_key`
- Exposes `/health` and `/api/info` endpoints

---

### Step 3 — Create a Docker Secret

Secrets are **encrypted** in the Swarm cluster. They are never stored as environment variables.

```bash
echo "s3cr3t-k3y-abc123" | docker secret create api_key -
```

Expected output: a short ID like `hyf4012s3y46bhn15zavnai7x`

Verify it was created:
```bash
docker secret ls
```

> Notice: you can see the name but **never the value**. Swarm encrypts it with AES-256.

---

### Step 4 — Deploy the Stack

```bash
docker stack deploy -c stack.yml swarm-demo
```

Expected output:
```
Creating network swarm-demo_app_overlay
Creating service swarm-demo_app
```

---

### Step 5 — Verify Everything Is Running

```bash
# See all services in the stack
docker service ls

# See each individual replica and its state
docker service ps swarm-demo_app
```

Expected output:
```
NAME                  CURRENT STATE
swarm-demo_app.1      Running 30 seconds ago
swarm-demo_app.2      Running 30 seconds ago
swarm-demo_app.3      Running 30 seconds ago
```

Wait ~15 seconds for health checks to pass. All 3 replicas should show **Running**.

---

### Step 6 — Open the App

Open your browser at:

```
http://localhost:8090
```

> Port mapping: `8090` (host) → `3000` (container). Always use **8090** in the browser.

You will see a card showing:
- The container hostname (changes on each refresh — round-robin load balancing)
- App version
- Request count for that replica
- The secret value (first 6 chars, masked)

**Refresh the page** several times — notice the hostname changes. That's the routing mesh distributing requests across 3 replicas.

---

## Demo 1 — Self-Healing

Swarm continuously watches your services. If a container dies, it restarts it automatically.

**Terminal 1** — watch replicas in real time:
```bash
watch -n1 'docker service ps swarm-demo_app --format "table {{.Name}}\t{{.CurrentState}}"'
```

**Terminal 2** — kill one container:
```bash
CONTAINER=$(docker ps --filter "name=swarm-demo_app" --format "{{.ID}}" | head -1)
docker kill $CONTAINER
```

What you will see in Terminal 1:
```
NAME               CURRENT STATE
swarm-demo_app.1   Failed 3 seconds ago     ← the one we killed
swarm-demo_app.1   Starting 1 second ago    ← Swarm already restarting it
swarm-demo_app.2   Running 2 minutes ago    ← untouched
swarm-demo_app.3   Running 2 minutes ago    ← untouched
```

Within ~10 seconds all 3 replicas are running again. No requests were lost.

---

## Demo 2 — Rolling Update (Zero Downtime)

**Terminal 1** — poll the API continuously:
```bash
watch -n0.5 'curl -s http://localhost:8090/api/info | python3 -m json.tool'
```

**Terminal 2** — build v2 and trigger the update:
```bash
docker build --build-arg APP_VERSION=2.0 -t swarm-demo-app:v2 ./app

docker service update \
  --image swarm-demo-app:v2 \
  --env-add APP_VERSION=2.0 \
  --env-add APP_COLOR="#26de81" \
  --update-parallelism 1 \
  --update-delay 10s \
  swarm-demo_app
```

What you will see in Terminal 1 during the update:
```
version: "1.0"   ← replica 1, before update
version: "1.0"   ← replica 2
version: "1.0"   ← replica 3
version: "2.0"   ← replica 1 updated ✅ (others still v1.0)
version: "1.0"   ← replica 2, still old version
version: "2.0"   ← replica 2 updated ✅
version: "2.0"   ← all updated ✅
```

Zero requests failed. The routing mesh automatically skips replicas that are mid-update.

The `order: start-first` in `stack.yml` is the key — Swarm starts the new container, waits for its health check to pass, **then** stops the old one. You briefly have 4 replicas instead of 3, but zero downtime.

---

## Demo 3 — Automatic Rollback

Simulate a bad deploy with a non-existent image:

```bash
docker service update \
  --image swarm-demo-app:this-tag-does-not-exist \
  --update-failure-action rollback \
  swarm-demo_app
```

Watch it detect the failure and roll back automatically:
```bash
docker service ps swarm-demo_app
```

Or trigger a manual rollback anytime:
```bash
docker service rollback swarm-demo_app
```

---

## Demo 4 — Docker Secrets Deep Dive

```bash
# List secrets (names only — values are never shown)
docker secret ls

# Inspect metadata (still no value)
docker secret inspect api_key

# Read the secret from inside a running container
docker exec \
  $(docker ps --filter "name=swarm-demo_app" --format "{{.ID}}" | head -1) \
  cat /run/secrets/api_key
```

Why this matters:
- `docker inspect <container>` does **not** reveal the value
- `docker service inspect` does **not** reveal it
- Only the container process that needs it can read it (as a file at `/run/secrets/`)
- Encrypted with AES-256 in the Swarm raft log

---

## Demo 5 — Scale Up and Down

```bash
# Scale to 6 replicas instantly
docker service scale swarm-demo_app=6
docker service ps swarm-demo_app

# Scale back down to 1
docker service scale swarm-demo_app=1
```

No redeployment needed — Swarm adjusts live.

---

## Useful Commands Reference

```bash
# Service overview
docker service ls
docker service ps swarm-demo_app
docker service inspect swarm-demo_app --pretty

# Logs from ALL replicas at once
docker service logs -f swarm-demo_app

# Shell into a running replica
docker exec -it \
  $(docker ps --filter "name=swarm-demo_app" --format "{{.ID}}" | head -1) sh

# Node info
docker node ls
docker node inspect self --pretty

# Network info
docker network ls | grep overlay
docker network inspect swarm-demo_app_overlay
```

---

## Understanding stack.yml

The `deploy:` block is what makes this a Swarm stack, not just a compose file:

```yaml
deploy:
  replicas: 3
  restart_policy:
    condition: on-failure
    max_attempts: 3
  update_config:
    parallelism: 1          # Update 1 replica at a time
    delay: 10s              # Wait 10s between replicas
    failure_action: rollback
    order: start-first      # Start new BEFORE stopping old = zero downtime
  rollback_config:
    parallelism: 1
    delay: 5s
```

Secrets are declared `external: true` — meaning they must be created with `docker secret create` **before** deploying the stack:

```yaml
secrets:
  api_key:
    external: true
```

---

## Tear Down

```bash
# Remove the entire stack (services + networks)
docker stack rm swarm-demo

# Remove the secret
docker secret rm api_key

# Leave Swarm entirely (only if you want to fully exit)
# docker swarm leave --force
```

---

## Key Takeaways

1. **`docker stack deploy`** is the Swarm equivalent of `docker compose up`
2. **Secrets** must be created before deployment — they are encrypted, never env vars
3. **Self-healing** happens automatically — Swarm reconciles desired vs actual state
4. **Rolling updates** with `order: start-first` give true zero downtime
5. **The routing mesh** means any node answers on the published port — even if the container isn't on that node
6. Port **8090** is the host port → container listens on **3000** internally
