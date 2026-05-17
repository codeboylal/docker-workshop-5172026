# Lab 02 — Your First Dockerfile
### Level: Beginner | Time: ~20 min

---

## What You'll Learn
- What a Dockerfile is and how to write one
- How to build an image from a Dockerfile
- How to tag, run, and push an image
- Layer caching — why Docker builds are fast after the first one

---

## Files in This Lab

```
lab-02-first-dockerfile/
├── Dockerfile      ← Instructions to build your image
└── index.html      ← The website we're serving
```

---

## Step 1 — Read the Dockerfile

Open `Dockerfile`. Every instruction creates a new **layer** in the image:

```
FROM   → which base image to start with
LABEL  → metadata (optional)
COPY   → copy files from your machine into the image
EXPOSE → document the port (does NOT publish it)
```

---

## Step 2 — Build the Image

```bash
docker build -t my-website:v1 .
```
| Part | Meaning |
|------|---------|
| `docker build` | Read the Dockerfile and create an image |
| `-t my-website:v1` | **Tag** the image: name=`my-website`, version=`v1` |
| `.` | **Build context** — send the current directory to Docker daemon |

Expected output:
```
[+] Building 3.2s (7/7) FINISHED
 => [internal] load build definition from Dockerfile
 => [internal] load .dockerignore
 => [1/2] FROM nginx:alpine
 => [2/2] COPY index.html /usr/share/nginx/html/index.html
 => exporting to image
 => naming to docker.io/library/my-website:v1
```

Each `[N/N]` line is one **layer** being processed.

---

## Step 3 — Verify the Image Was Created

```bash
docker images
```
```
REPOSITORY    TAG   IMAGE ID       CREATED          SIZE
my-website    v1    8c2f4a1b3d9e   10 seconds ago   45.6MB
nginx         alpine 3c277688dc9c   2 days ago       45.3MB
```

Your image (`my-website:v1`) is only slightly larger than the base image because we only added one HTML file.

---

## Step 4 — Run a Container from Your Image

```bash
docker run -d -p 8080:80 --name lab02 my-website:v1
```
| Flag | Meaning |
|------|---------|
| `-d` | Detached — runs in background |
| `-p 8080:80` | Forward host port 8080 → container port 80 |
| `--name lab02` | Give the container a name |
| `my-website:v1` | The image to use |

Open → **http://localhost:8080**

You should see the workshop page.

---

## Step 5 — Understand Layer Caching

Modify `index.html` slightly (change any text), then rebuild:

```bash
docker build -t my-website:v2 .
```

Notice the output:
```
 => CACHED [1/2] FROM nginx:alpine       ← layer reused from cache!
 => [2/2] COPY index.html ...            ← only this layer re-runs
```

Docker caches each layer. If nothing changed in a layer, it reuses the cached result. This makes rebuilds **very fast**.

> Rule: put things that change less frequently **earlier** in the Dockerfile.
> Things that change often go **later** (so only those layers are rebuilt).

---

## Step 6 — Tag the Same Image with Multiple Tags

```bash
docker tag my-website:v1 my-website:latest
docker tag my-website:v1 my-website:stable
docker images my-website
```
> Tags are just **labels** pointing to the same image ID. No duplication.

---

## Step 7 — See the Image Layers

```bash
docker history my-website:v1
```
```
IMAGE          CREATED        CREATED BY                                 SIZE
8c2f4a1b3d9e   2 min ago      COPY index.html /usr/share/nginx/html/...  2.47kB
<missing>      2 days ago     /bin/sh -c nginx ... (nginx base layers)   ...
```
> Shows each layer, when it was created, and how big it is.

---

## Step 8 — Clean Up

```bash
docker stop lab02
docker rm lab02
docker rmi my-website:v1 my-website:v2 my-website:latest my-website:stable
```

---

## Dockerfile Instructions Summary

| Instruction | Purpose | Example |
|-------------|---------|---------|
| `FROM` | Set base image | `FROM node:20-alpine` |
| `LABEL` | Add metadata | `LABEL maintainer="you@email.com"` |
| `RUN` | Execute command during build | `RUN npm install` |
| `COPY` | Copy files into image | `COPY . /app` |
| `ADD` | Like COPY but can untar/download (use COPY instead) | |
| `WORKDIR` | Set working directory | `WORKDIR /app` |
| `ENV` | Set environment variable | `ENV NODE_ENV=production` |
| `EXPOSE` | Document the port | `EXPOSE 3000` |
| `CMD` | Default command when container starts | `CMD ["node", "app.js"]` |
| `ENTRYPOINT` | Like CMD but harder to override | `ENTRYPOINT ["nginx"]` |

---

## .dockerignore (Best Practice)

Create a `.dockerignore` file to exclude files from the build context:

```
node_modules
.git
.env
*.log
```

> Works like `.gitignore`. Keeps the build context small and prevents secrets from leaking into the image.

---

**→ Next Lab: Volumes & Port Mapping**
