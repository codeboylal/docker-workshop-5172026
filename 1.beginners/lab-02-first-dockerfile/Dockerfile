# ── INSTRUCTION 1: FROM ───────────────────────────────────────────────────────
# Every Dockerfile starts with FROM. It sets your base image.
# Think of it as: "I want to start with this pre-built environment."
# nginx:alpine = official nginx web server built on tiny Alpine Linux (~45MB)
FROM nginx:alpine

# ── INSTRUCTION 2: LABEL ──────────────────────────────────────────────────────
# Metadata for the image. Optional but good practice.
# View with: docker inspect <image>
LABEL maintainer="workshop@example.com"
LABEL description="Beginner lab — first Dockerfile"
LABEL version="1.0"

# ── INSTRUCTION 3: COPY ───────────────────────────────────────────────────────
# COPY <src-on-your-machine>  <dest-inside-container>
# Copies our HTML file into nginx's default web root.
# nginx will serve anything inside /usr/share/nginx/html/
COPY index.html /usr/share/nginx/html/index.html

# ── INSTRUCTION 4: EXPOSE ─────────────────────────────────────────────────────
# Documents which port the container service listens on.
# ⚠ This does NOT publish the port — it's documentation + a hint to docker run.
# Actual publishing happens with: docker run -p 8080:80
EXPOSE 80

# nginx:alpine already has a CMD set in its base image:
# CMD ["nginx", "-g", "daemon off;"]
# So we don't need to add one — it's inherited.
