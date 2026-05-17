# Lab 03 — Volumes & Port Mapping
### Level: Beginner | Time: ~20 min

---

## What You'll Learn
- How port mapping works (`-p hostPort:containerPort`)
- How to mount local files into a container (bind mounts)
- How to use named volumes for persistent data
- How to inspect and manage volumes

---

## Part A — Port Mapping in Depth

### Understanding -p

```
-p 8080:80
     │    └── Container port (what the process listens on inside the container)
     └─────── Host port (what you type in the browser on your machine)
```

### Different port mapping examples

```bash
# Map host 8080 → container 80
docker run -d -p 8080:80 --name portdemo nginx:alpine

# Map host 9090 → container 80 (same container port, different host port)
docker run -d -p 9090:80 --name portdemo2 nginx:alpine

# Let Docker choose a random host port automatically
docker run -d -p 80 --name portdemo3 nginx:alpine

# Check which host port was assigned
docker port portdemo3
# Output: 80/tcp -> 0.0.0.0:32768

# List all port mappings for a container
docker port portdemo
```

### Bind to a specific interface

```bash
# Only allow connections from localhost (not from the network)
docker run -d -p 127.0.0.1:8080:80 --name local-only nginx:alpine

# Allow from any interface (default)
docker run -d -p 0.0.0.0:8080:80 --name any-interface nginx:alpine
```

### Clean up

```bash
docker stop portdemo portdemo2 portdemo3 local-only any-interface
docker rm portdemo portdemo2 portdemo3 local-only any-interface
```

---

## Part B — Bind Mounts (Live File Editing)

A **bind mount** maps a directory/file on your host directly into the container.
Changes on your host are immediately visible inside the container — no rebuild!

### Step 1 — Build the image

```bash
docker build -t live-site .
```
> This Dockerfile has no COPY instruction — it's just nginx:alpine.
> We'll supply the files at runtime with -v.

### Step 2 — Run with a bind mount

```bash
docker run -d \
  -p 8080:80 \
  -v $(pwd)/website:/usr/share/nginx/html \
  --name live-demo \
  live-site
```
| Part | Meaning |
|------|---------|
| `-v $(pwd)/website` | The **source**: absolute path to your local `website/` folder |
| `:/usr/share/nginx/html` | The **destination**: where it mounts inside the container |
| `$(pwd)` | Shell expands this to your current absolute path |

Open → **http://localhost:8080**

### Step 3 — Edit a file and see live changes

1. Open `website/index.html` in your text editor
2. Change the `<h1>` text to anything you want
3. Save the file
4. Refresh http://localhost:8080

The change appears immediately — no restart, no rebuild.

### How to verify the mount is active

```bash
docker inspect live-demo --format '{{json .Mounts}}'
```
```json
[{"Type":"bind","Source":"/home/user/lab-03/website","Destination":"/usr/share/nginx/html","Mode":"","RW":true}]
```

### Mount in read-only mode (safer for serving static files)

```bash
docker run -d \
  -p 8081:80 \
  -v $(pwd)/website:/usr/share/nginx/html:ro \
  --name live-readonly \
  live-site
```
> `:ro` = read-only. The container cannot modify the files.

---

```
Read-Only Example: docker exec -it live-readonly touch /usr/share/nginx/html/test.txt
```

## Part C — Named Volumes (Persistent Data)

Bind mounts use a **specific host path**. Named volumes are managed by Docker — they live in Docker's storage area and survive container restarts/deletions.

### Create a named volume

```bash
docker volume create mydata
```
> Creates a volume named `mydata`. Docker manages where it lives on disk.

### List all volumes

```bash
docker volume ls
```
```
DRIVER    VOLUME NAME
local     mydata
```

### Inspect a volume

```bash
docker volume inspect mydata
```
```json
[{
    "Name": "mydata",
    "Driver": "local",
    "Mountpoint": "/var/lib/docker/volumes/mydata/_data",
    ...
}]
```

### Use a named volume with a container

```bash
docker run -d \
  -p 8082:80 \
  -v mydata:/usr/share/nginx/html \
  --name volume-demo \
  nginx:alpine
```
> nginx will use `mydata` as its web root. Data persists even if the container is deleted.

### Copy a file into a named volume via a container

```bash
docker cp website/index.html volume-demo:/usr/share/nginx/html/index.html
```
> `docker cp` copies files between your host and a container (or vice versa).

Open → **http://localhost:8082**

### Verify data persists

```bash
# Delete the container
docker stop volume-demo && docker rm volume-demo

# Create a new container using the SAME volume
docker run -d -p 8083:80 -v mydata:/usr/share/nginx/html --name volume-demo2 nginx:alpine
```

Open → **http://localhost:8083** — the file is still there!

### Remove a volume

```bash
docker volume rm mydata
# Error if any container (even stopped) uses it

# Remove all unused volumes
docker volume prune
```

---

## Part D — Comparison: Bind Mount vs Named Volume

| Feature | Bind Mount | Named Volume |
|---------|-----------|--------------|
| Path control | You specify host path | Docker manages path |
| Use case | Development (live editing) | Production data, databases |
| Portability | Tied to your machine's path | Works on any Docker host |
| Backup | Manual (just the host folder) | `docker run --volumes-from` |
| Performance | Same filesystem | Same or slightly faster |

---

## Quick Reference

```bash
# Port mapping
-p 8080:80                        # host:container
-p 127.0.0.1:8080:80              # bind to localhost only

# Bind mount
-v /absolute/host/path:/container/path
-v $(pwd)/folder:/container/path   # relative using $(pwd)
-v $(pwd)/file.conf:/etc/app.conf:ro  # read-only

# Named volume
docker volume create mydata
-v mydata:/container/path

# Volume management
docker volume ls
docker volume inspect mydata
docker volume rm mydata
docker volume prune
docker cp local.txt container:/path   # copy into container
docker cp container:/path local.txt   # copy out of container
```

---

**→ Next: Intermediate Labs — Multi-stage builds, ENV vars, Docker Compose**
