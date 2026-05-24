# Lab: nginx Load Balancer
### Level: Advance | Time: ~30 min

---

## What You'll Learn
- Nginx `upstream` block with round-robin load balancing
- How Docker DNS resolves service names to container IPs
- Proving round-robin with response headers (`X-Upstream-Addr`)
- The difference between nginx LB and Docker's built-in DNS round-robin

---

## Architecture

```
                  ┌─────────────────────────────┐
  Browser :8080 → │  nginx (lb_nginx)            │
                  │  upstream app_cluster        │
                  └──────┬──────────┬────────────┘
                         │  round   │  robin
               ┌─────────┘          └──────────┐
               ▼                    ▼           ▼
          ┌─────────┐         ┌─────────┐  ┌─────────┐
          │ app_1   │         │ app_2   │  │ app_3   │
          │ :3000   │         │ :3000   │  │ :3000   │
          └─────────┘         └─────────┘  └─────────┘
```

---

## Quick Start

```bash
# Build and launch
docker compose up -d --build

# Wait for all containers to be healthy
docker compose ps
```

Open **http://localhost:8080** in your browser.  
Refresh repeatedly — the page color and hostname change each time (round-robin!).

---

## See Round-Robin in Action

### Option A — Script
```bash
./demo.sh
# Sends 9 requests and shows which backend handled each
```

### Option B — Manual curl
```bash
for i in {1..9}; do
  curl -s -o /dev/null -w "Request $i → upstream: %{header:X-Upstream-Addr}\n" http://localhost:8080
done
```

Expected output (IPs cycle between the 3 containers):
```
Request 1 → upstream: 172.20.0.2:3000
Request 2 → upstream: 172.20.0.3:3000
Request 3 → upstream: 172.20.0.4:3000
Request 4 → upstream: 172.20.0.2:3000   ← cycles back to first
Request 5 → upstream: 172.20.0.3:3000
...
```

### Option C — Live watch
```bash
./demo.sh watch
# Streams real-time updates every 500ms — watch the IP change
```

---

## Read the nginx Config

Open `nginx/nginx.conf`. The key part:

```nginx
upstream app_cluster {
    server app_1:3000;    # Docker resolves "app_1" → container IP
    server app_2:3000;
    server app_3:3000;
    # No algorithm specified = round-robin (nginx default)
}

location / {
    proxy_pass         http://app_cluster;    # LB to the upstream group
    add_header X-Upstream-Addr $upstream_addr always;  # Which backend answered?
}
```

**Why Docker service names work**: Docker's embedded DNS resolves `app_1` to the IP of container `lb_app_1`. nginx resolves all 3 names at startup and builds the upstream pool.

---

## Inspect nginx Logs

nginx logs show upstream selection:
```bash
docker compose logs -f nginx
```
```
172.20.0.1 → upstream:172.20.0.2:3000  [24/May/2026:09:00:01]  "GET / HTTP/1.1" 200
172.20.0.1 → upstream:172.20.0.3:3000  [24/May/2026:09:00:02]  "GET / HTTP/1.1" 200
172.20.0.1 → upstream:172.20.0.4:3000  [24/May/2026:09:00:03]  "GET / HTTP/1.1" 200
```

---

## Simulate a Container Failure

```bash
# Kill one backend
docker stop lb_app_2

# Keep sending requests — nginx routes around the dead container
for i in {1..6}; do
  curl -s -o /dev/null -w "%{header:X-Upstream-Addr}\n" http://localhost:8080
done
# Only lb_app_1 and lb_app_3 IPs appear now

# Bring it back
docker start lb_app_2
```

nginx marks a backend as unavailable when it fails to connect and automatically removes it from the rotation. It comes back once connections succeed again.

---

## Challenge

Edit `nginx/nginx.challenge.conf` to configure the load balancer from scratch.  
Fill in all 4 TODOs, then verify:

```bash
# Swap to the challenge config
cp nginx/nginx.conf nginx/nginx.conf.backup
cp nginx/nginx.challenge.conf nginx/nginx.conf

# Restart nginx to reload config
docker compose restart nginx

# Verify your solution
for i in {1..9}; do
  curl -s -o /dev/null -w "%{header:X-Upstream-Addr}\n" http://localhost:8080
done
# Should see 3 different IPs cycling
```

---

## nginx Load Balancing Algorithms

nginx supports multiple upstream algorithms. Try each:

```nginx
upstream app_cluster {
    # Round-robin (default) — requests distributed evenly in order
    server app_1:3000;
    server app_2:3000;
    server app_3:3000;
}

upstream app_cluster {
    # Least connections — next request goes to server with fewest active connections
    least_conn;
    server app_1:3000;
    server app_2:3000;
    server app_3:3000;
}

upstream app_cluster {
    # IP Hash — same client always hits same backend (sticky sessions)
    ip_hash;
    server app_1:3000;
    server app_2:3000;
    server app_3:3000;
}

upstream app_cluster {
    # Weighted — send 3x more traffic to app_1
    server app_1:3000 weight=3;
    server app_2:3000;
    server app_3:3000;
}
```

After each change: `docker compose restart nginx`

---

## Tear Down

```bash
docker compose down
docker compose down --rmi all   # also remove built images
```
