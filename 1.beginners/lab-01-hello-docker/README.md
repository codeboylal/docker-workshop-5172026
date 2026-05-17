# Lab 01 — Hello Docker
### Level: Beginner | Time: ~20 min

---

## What You'll Learn
- What Docker images and containers are
- How to pull, run, stop, and delete containers
- How to inspect logs, exec into a container, and clean up

---

## 0. Verify Docker Is Running

```bash
docker version
```
> Shows the Docker **Client** (CLI) and **Server** (daemon) versions.
> If the server block is missing, Docker is not running — start it first.

```bash
docker info
```
> Detailed system-wide info: number of containers, images, storage driver, OS.

---

## 1. Pull an Image

```bash
docker pull nginx:alpine
```
| Part | Meaning |
|------|---------|
| `docker pull` | Download an image from Docker Hub (registry) |
| `nginx` | The image name |
| `alpine` | The tag — `alpine` = built on Alpine Linux (tiny, ~5 MB) |
| no tag = `:latest` | If you omit the tag, Docker pulls `:latest` |

```bash
docker pull hello-world
docker pull ubuntu:22.04
```

---

## 2. List Downloaded Images

```bash
docker images
```
```
REPOSITORY   TAG       IMAGE ID       CREATED        SIZE
nginx        alpine    3c277688dc9c   2 days ago     45.3MB
hello-world  latest    ee301c921b8a   2 months ago   9.14kB
ubuntu       22.04     a6ce3726e3fb   3 weeks ago    77.9MB
```
| Column | Meaning |
|--------|---------|
| `REPOSITORY` | Image name |
| `TAG` | Version/variant |
| `IMAGE ID` | Unique short hash (first 12 chars of full SHA256) |
| `SIZE` | Uncompressed size on disk |

---

## 3. Run Your First Container

```bash
docker run hello-world
```
> Docker pulls (if not already local), creates a container, runs it, and exits.
> This confirms Docker is working end-to-end.

---

## 4. Run nginx (Web Server)

```bash
docker run --name my-nginx -p 8080:80 -d nginx:alpine
```
| Flag | Meaning |
|------|---------|
| `--name my-nginx` | Give the container a human-readable name |
| `-p 8080:80` | Map **host** port 8080 → **container** port 80 |
| `-d` | Detached mode — runs in the background (daemon) |
| `nginx:alpine` | The image to use |

Open http://localhost:8080 in a browser — you should see the nginx welcome page.

---

## 5. List Running Containers

```bash
docker ps
```
```
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                  NAMES
a3f1c2b4d5e6   nginx:alpine   "/docker-entrypoint.…"   3 seconds ago   Up 2 seconds   0.0.0.0:8080->80/tcp   my-nginx
```

```bash
docker ps -a
```
> `-a` = **all** — shows running AND stopped containers.
> (hello-world finished and exited; you'll see it here)

---

## 6. View Container Logs

```bash
docker logs my-nginx
```
> Shows stdout/stderr output from the container process.

```bash
docker logs -f my-nginx
```
> `-f` = **follow** — streams live logs (like `tail -f`). Press Ctrl+C to stop.

---

## 7. Execute a Command Inside a Running Container

```bash
docker exec -it my-nginx sh
```
| Flag | Meaning |
|------|---------|
| `exec` | Run a command in a **running** container (not a new one) |
| `-i` | Interactive — keep stdin open |
| `-t` | Allocate a terminal (tty) |
| `my-nginx` | Target container (name or ID) |
| `sh` | The command to run (Alpine uses `sh`, not `bash`) |

You're now inside the container. Try:
```sh
ls /usr/share/nginx/html     # the web root
cat /etc/nginx/nginx.conf    # nginx config
whoami                       # which user you're running as
exit                         # leave the container
```

---

## 8. Inspect a Container

```bash
docker inspect my-nginx
```
> Returns full JSON details: IP address, mounts, env vars, networking, restart policy.

```bash
docker inspect my-nginx | grep IPAddress
```
> Grep for just the container's internal IP.

---

## 9. Stop and Start a Container

```bash
docker stop my-nginx
```
> Sends **SIGTERM** to the main process, waits 10s, then **SIGKILL**.
> Container still exists — just stopped.

```bash
docker start my-nginx
```
> Restarts a stopped container (keeps its configuration).

```bash
docker restart my-nginx
```
> Stop + Start in one command.

---

## 10. Remove a Container

```bash
# Must be stopped first
docker stop my-nginx
docker rm my-nginx
```

```bash
# Or force-remove a running container (use carefully!)
docker rm -f my-nginx
```

```bash
# Remove ALL stopped containers at once
docker container prune
```
> Docker will ask for confirmation. All stopped containers are removed.

---

## 11. Remove an Image

```bash
docker rmi hello-world
```
> Remove an image by name. Fails if a container (even stopped) uses it.

```bash
docker rmi nginx:alpine
```

```bash
# Remove ALL unused images
docker image prune -a
```
> `-a` removes all images not used by any container (not just dangling ones).

---

## 12. System Cleanup (One-Liner)

```bash
docker system prune
```
> Removes: stopped containers + dangling images + unused networks + build cache.

```bash
docker system prune -a
```
> Same but also removes **all** unused images (even tagged ones).

---

## Quick Reference Card

```
docker pull <image>           # download image
docker images                 # list images
docker run -d -p host:cont    # run container detached + port map
docker ps                     # list running containers
docker ps -a                  # list all containers
docker logs -f <name>         # follow logs
docker exec -it <name> sh     # shell into container
docker stop <name>            # graceful stop
docker start <name>           # restart stopped container
docker rm <name>              # delete container
docker rmi <image>            # delete image
docker system prune -a        # clean everything unused
```

---

## Key Concepts

```
Image  = a read-only template (like a class in OOP)
       = layers stacked on top of each other

Container = a running instance of an image (like an object)
          = image + a writable layer on top
          = isolated process on your host machine

Registry = a place to store images (Docker Hub = default public registry)
```

**→ Next Lab: Build your own image with a Dockerfile**
