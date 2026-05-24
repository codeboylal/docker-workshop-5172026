# Podman 01 — Basics (CLI Compatibility with Docker)

---

## The Alias Trick

Almost every Docker command works in Podman identically.

```bash
alias docker=podman
```

> Add this to `~/.bashrc` or `~/.zshrc` for a permanent alias.
> Docker Compose scripts, CI pipelines, and documentation all "just work."

---

## Core Commands — Side by Side

```bash
# Pull an image
podman pull nginx:alpine         # same as: docker pull nginx:alpine

# Run a container
podman run -d -p 8080:80 --name web nginx:alpine

# List running containers
podman ps

# List all containers (including stopped)
podman ps -a

# Stop a container
podman stop web

# Remove a container
podman rm web

# List images
podman images

# Remove an image
podman rmi nginx:alpine

# Exec into a container
podman exec -it web sh

# View logs
podman logs -f web

# Inspect
podman inspect web
```

All of these work exactly as in Docker.

---

## Podman-Specific Commands

```bash
# Show which user is running the container (rootless: your user)
podman top web user
# USER
# 1000 (your UID — not root!)

# Show the container's process tree on the HOST
podman top web hpid,ppid,pid,comm
# Shows actual host PIDs — containers are just processes

# Mount a container's filesystem locally (no scp needed)
podman mount web
# /var/lib/containers/storage/overlay/abc123/merged
# You can browse the container's filesystem directly

podman umount web

# Checkpoint and restore a container (CRIU, if installed)
# Pause a container mid-execution and restore it later — even on a different machine
podman container checkpoint web
podman container restore web
```

---

## Storage Locations

Podman (rootless) stores everything in your **home directory** — no root access needed:

```
~/.local/share/containers/storage/   ← images, layers
~/.config/containers/                ← configuration
/tmp/run/1000/libpod/                ← runtime state
```

vs Docker:
```
/var/lib/docker/                     ← requires root
```

```bash
# Show storage info
podman system info | grep -A5 store

# Show disk usage
podman system df
```

---

## Container Registry Configuration

```bash
cat /etc/containers/registries.conf
```
```toml
# Podman searches these registries in order when no registry is specified
[registries.search]
registries = ['docker.io', 'quay.io', 'registry.fedoraproject.org']
```

```bash
# Pull from quay.io (Red Hat's registry) — no prefix needed if configured
podman pull nginx:alpine            # tries docker.io/library/nginx:alpine
podman pull quay.io/nginx/nginx     # explicit registry
```

---

## Build Images with Podman

Podman uses **Buildah** under the hood for building images.

```bash
# Build from Dockerfile — same command as Docker
podman build -t my-app:v1 .

# Multi-stage build
podman build --target production -t my-app:prod .

# Build without cache
podman build --no-cache -t my-app:v1 .
```

---

## Cleanup

```bash
# Remove all stopped containers
podman container prune

# Remove all unused images
podman image prune -a

# Remove everything: containers, images, volumes, networks
podman system prune -a
```
