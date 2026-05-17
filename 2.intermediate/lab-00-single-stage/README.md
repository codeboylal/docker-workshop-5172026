# Single-Stage Docker Image

This repository contains a simple single-stage Docker build for a frontend application.

## 1. Build the single-stage image

```bash
docker build -t frontend:single-stage .
```

## 2. Run the container

```bash
docker run -d -p 3000:3000 --name web-bloated frontend:single-stage
```

After running the container, the frontend app should be accessible at `http://localhost:3000`.