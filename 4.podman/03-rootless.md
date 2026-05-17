# Podman 03 — Rootless Containers

---

## Why Rootless Matters

In Docker, the daemon runs as **root**. If a container escapes (vulnerability), the attacker has root on your host.

Podman runs containers as **your user** by default. A container escape gets attacker only your user privileges — contained.

```bash
# With Docker — who owns container processes on the HOST?
docker run -d nginx:alpine
ps aux | grep nginx
# root   1234  ...  nginx   ← running as root on YOUR machine!

# With Podman — who owns container processes on the HOST?
podman run -d docker.io/library/nginx:alpine
ps aux | grep nginx
# youruser 5678 ... nginx   ← your user account, not root
```

---

## How Rootless Works — User Namespace Mapping

Podman uses Linux **user namespaces** to map container UIDs to host UIDs.

```
Inside container          On the host
─────────────────         ─────────────────
UID 0 (root)     ──────▶  UID 100000 (non-root)
UID 1000 (app)   ──────▶  UID 101000 (non-root)
```

The container thinks it's running as root. On the host, it's mapped to an unprivileged UID.

```bash
# Check your user's subUID and subGID mappings
cat /etc/subuid
# youruser:100000:65536   ← 65536 UIDs allocated for rootless mapping

cat /etc/subgid
# youruser:100000:65536
```

---

## Verify Rootless Operation

```bash
# Run a container that tries to do root things
podman run --rm alpine id
# uid=0(root) gid=0(root) groups=0(root)  ← looks like root INSIDE container

# Check the same container process on the HOST (open another terminal)
podman run --rm alpine sleep 60 &
ps aux | grep sleep
# youruser  1234  ...  sleep 60   ← NOT root on the host!
```

---

## Rootless Limitations and Workarounds

### 1. Port binding below 1024 (privileged ports)

Non-root users can't bind to ports < 1024 (80, 443, 22, etc.):

```bash
podman run -d -p 80:80 nginx:alpine
# Error: ...permission denied...
```

**Workaround A: Use a high port**
```bash
podman run -d -p 8080:80 nginx:alpine   # works fine
```

**Workaround B: Enable via kernel parameter**
```bash
sudo sysctl net.ipv4.ip_unprivileged_port_start=80
# Now rootless containers can bind to port 80
```

**Workaround C: Use firewall redirect**
```bash
sudo iptables -t nat -A PREROUTING -p tcp --dport 80 -j REDIRECT --to-port 8080
```

### 2. Volumes with files owned by root

```bash
# If a Dockerfile creates files as root, rootless might have permission issues
# Fix: specify the user in the run command
podman run -d --user 1000:1000 myapp:latest
```

### 3. No automatic network bridge (older systems)

On some systems, rootless Podman uses **slirp4netns** instead of CNI bridge networking:

```bash
# Install if missing
sudo apt install -y slirp4netns

# Check which network backend is used
podman info | grep networkBackend
```

---

## Running as Root When Necessary

When you truly need root (e.g., for network tools, system containers):

```bash
# Run with sudo — uses system-wide storage, not your user's storage
sudo podman run -d -p 80:80 nginx:alpine

# Or use --privileged (gives full access to host devices)
podman run --rm --privileged alpine dmesg | head
```

> `--privileged` is a last resort. Avoid in production.

---

## Security Comparison

```
Docker (root daemon):
  Attack surface: Docker socket is world-readable by docker group members
  Container escape: attacker gets root on host
  Any docker group member = effective root

Podman (rootless):
  Attack surface: no daemon, no socket (unless explicitly started)
  Container escape: attacker gets your user account only
  Each user has isolated container storage
```

```bash
# Check if Docker socket exists and its permissions (Docker)
ls -la /var/run/docker.sock
# srw-rw---- 1 root docker ...  ← accessible to 'docker' group

# Podman: no daemon, no persistent socket
ls -la /var/run/podman.sock
# ls: cannot access '/var/run/podman.sock': No such file or directory
# (socket only exists when explicitly started with 'podman system service')
```

---

## Rootless + SELinux / AppArmor

Podman integrates with Linux security modules:

```bash
# Run with SELinux label (on SELinux-enabled systems like RHEL/Fedora)
podman run -d -v $(pwd)/data:/data:Z nginx:alpine
# :Z = relabel the volume for SELinux access

# Run read-only container (filesystem inside container is read-only)
podman run --read-only -d nginx:alpine
```
