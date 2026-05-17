# ╔══════════════════════════════════════════════════════════════════════════════╗
# ║  MULTI-STAGE BUILD                                                           ║
# ║                                                                              ║
# ║  Problem without it:                                                         ║
# ║    If you use node:20 to build, your final image is ~1GB (includes Node,     ║
# ║    npm, build tools, source maps, devDependencies... all unneeded junk)      ║
# ║                                                                              ║
# ║  Solution with multi-stage:                                                  ║
# ║    Stage 1 (builder): use Node to run the build → produces dist/             ║
# ║    Stage 2 (production): use tiny nginx to serve dist/ → ~45MB image         ║
# ║    The builder stage is DISCARDED — only the final stage ships.              ║
# ╚══════════════════════════════════════════════════════════════════════════════╝

# ─── STAGE 1: Builder ────────────────────────────────────────────────────────
# "AS builder" gives this stage a name so Stage 2 can reference it.
FROM node:20-alpine AS builder

# Set the working directory inside this stage's container
WORKDIR /app

# Copy package files FIRST (before source code).
# Why? Docker caches layers. If package.json didn't change,
# `npm install` won't re-run — even if source files changed.
# This is the most impactful caching optimization in Dockerfiles.
COPY package.json ./

# Install dependencies (no devDependencies needed beyond build script)
RUN npm install

# Copy the rest of the source files
COPY build.js ./
COPY config.json ./

# Run the build script — generates the dist/ folder
RUN npm run build

# At this point, dist/index.html exists inside the builder stage.
# The node_modules and source files are NOT copied forward.

# ─── STAGE 2: Production ──────────────────────────────────────────────────────
# A completely fresh image — no Node.js, no npm, no source code.
FROM nginx:alpine AS production

# Copy ONLY the built files from Stage 1 (the "builder" stage)
# Syntax: COPY --from=<stage-name> <source-in-stage1> <dest-in-stage2>
COPY --from=builder /app/dist /usr/share/nginx/html

# Document the port
EXPOSE 80

# nginx:alpine's CMD is inherited: ["nginx", "-g", "daemon off;"]
