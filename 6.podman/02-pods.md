# Podman 02 — Pods

---

## What Is a Pod?

A **pod** is a group of one or more containers that:
- Share the **same network namespace** (same IP, same ports)
- Share the **same IPC namespace** (can communicate via shared memory)
- Are scheduled and managed together

This is the **same concept as a Kubernetes Pod** — Podman pods map directly to K8s pods.

```
┌──────────────────────────────── Pod ─────────────────────────────────────┐
│  IP: 10.88.0.5                                                           │
│                                                                          │
│  ┌────────────────────┐    ┌────────────────────┐    ┌──────────────┐    │
│  │  infra container   │    │  nginx container   │    │  app         │    │
│  │  (pause process)   │    │  :80               │    │  container   │    │
│  │  holds network     │    │                    │    │  :3000       │    │
│  └────────────────────┘    └────────────────────┘    └──────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
         ▲ Podman creates this automatically for every pod
```

---

## Why Use Pods?

- **Networking**: containers in a pod talk to each other via `localhost` (not service names)
- **Kubernetes compatibility**: write pods locally, deploy to K8s with minimal changes
- **Lifecycle management**: start/stop an entire pod with one command

---

## Lab — Run nginx + redis in a Pod

### Step 1 — Create the pod

```bash
podman pod create \
  --name workshop-pod \
  -p 8080:80 \
  -p 6379:6379
```
| Flag | Meaning |
|------|---------|
| `--name workshop-pod` | Name the pod |
| `-p 8080:80` | Port mapping applies to the **pod**, not a specific container |
| `-p 6379:6379` | All ports for all containers in this pod are declared here |

```bash
# Verify the pod was created
podman pod ls
# POD ID        NAME           STATUS    CREATED         INFRA ID      # OF CONTAINERS
# a1b2c3d4e5f6  workshop-pod   Created   5 seconds ago   ...           1
# (1 = the infra container created automatically)
```

### Step 2 — Add containers to the pod

```bash
# Add nginx to the pod
podman run -d \
  --pod workshop-pod \
  --name pod-nginx \
  nginx:alpine
```
```bash
# Add redis to the pod
podman run -d \
  --pod workshop-pod \
  --name pod-redis \
  redis:alpine
```

```bash
# List the pod and its containers
podman pod ps
podman ps --pod
```

### Step 3 — Verify containers share a network

Because they're in the same pod, nginx and redis share the same IP.
Inside any container, other containers are reachable via `localhost`:

```bash
# Open a shell in the nginx container
podman exec -it pod-nginx sh

# From inside nginx container, reach redis on localhost (NOT "pod-redis")
# Because they share the same network namespace
apk add --no-cache redis
redis-cli -h localhost -p 6379 ping
# PONG

exit
```

This is fundamentally different from Docker Compose (where containers use service names like `redis`).

### Step 4 — Start, stop, restart the entire pod

```bash
# Stop ALL containers in the pod
podman pod stop workshop-pod

# Start ALL containers in the pod
podman pod start workshop-pod

# Restart ALL containers in the pod
podman pod restart workshop-pod

# Show pod statistics (CPU, memory for all containers)
podman pod stats workshop-pod
```

### Step 5 — Remove the pod

```bash
# Remove pod and ALL its containers
podman pod rm -f workshop-pod
```

---

## Generate Kubernetes YAML from a Pod

This is where Podman gets interesting. You build locally, then export to Kubernetes:

```bash
# Start fresh pod (if you cleaned up above)
podman pod create --name demo-pod -p 8080:80
podman run -d --pod demo-pod --name demo-nginx nginx:alpine

# Generate Kubernetes-compatible YAML
podman generate kube demo-pod > demo-pod.yaml

cat demo-pod.yaml
```

You'll see a real Kubernetes `Pod` manifest. Deploy it to any K8s cluster:
```bash
kubectl apply -f demo-pod.yaml   # works on real Kubernetes!
```

---

## Clean Up

```bash
podman pod rm -f demo-pod
podman pod rm -f workshop-pod
```
