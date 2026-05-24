# Podman — Core Features
### Separate Workshop Section | Kali Linux / RHEL-based systems

---

## What Is Podman?

Podman (Pod Manager) is a container engine developed by Red Hat.
It is a **drop-in replacement for Docker** with key architectural differences.

```
Docker:  CLI → Docker Daemon (root) → container
Podman:  CLI →          container   (no daemon!)
```

### Key Differences at a Glance

| Feature | Docker | Podman |
|---------|--------|--------|
| Architecture | Client-Daemon | Daemonless (fork/exec) |
| Root required? | Yes (daemon runs as root) | No — rootless by default |
| Pods | No native concept | Yes — like Kubernetes pods |
| systemd integration | Limited | First-class (`podman generate systemd`) |
| Compose support | `docker compose` | `podman-compose` (or Docker Compose) |
| Image format | OCI-compatible | OCI-compatible (same images!) |
| Docker Socket | `/var/run/docker.sock` | Can emulate via `podman system service` |
| CLI compatibility | — | ~95% compatible (`alias docker=podman`) |

---

## Install on Kali Linux / Debian

```bash
sudo apt update && sudo apt install -y podman

# Verify
podman --version
# podman version 4.x.x

# Enable rootless cgroups (if not already enabled)
sudo apt install -y uidmap slirp4netns
```

---

## Labs in This Section

| File | Topic |
|------|-------|
| [01-basics.md](01-basics.md) | Core commands — identical to Docker CLI |
| [02-pods.md](02-pods.md) | Pods — grouping containers like Kubernetes |
| [03-rootless.md](03-rootless.md) | Rootless containers — no root, no daemon |
| [04-systemd.md](04-systemd.md) | Running containers as systemd services |
