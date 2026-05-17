# ╔══════════════════════════════════════════════════════════════════════════════╗
# ║  PRODUCTION-GRADE FRONTEND DOCKERFILE                                      ║
# ║  Pattern: multi-stage build                                                ║
# ║    Stage 1 (builder): Node builds the React app → outputs dist/           ║
# ║    Stage 2 (production): nginx serves the static dist/ files              ║
# ║  Result: ~45MB image (no Node.js in production!)                           ║
# ╚══════════════════════════════════════════════════════════════════════════════╝

# ─── Stage 1: Build the React app ─────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package manifests first → enables Docker layer cache for node_modules.
# npm install only re-runs when package.json or package-lock.json changes.
COPY package.json ./

# npm install — installs all dependencies.
# In CI/CD with a lockfile, prefer: npm ci
RUN npm install

# Copy the rest of the source code
COPY . .

# Vite build produces the optimized production bundle in dist/
RUN npm run build

# ─── Stage 2: Serve with nginx ────────────────────────────────────────────────
FROM nginx:alpine AS production

# Copy the built static files from Stage 1
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy the SPA-aware nginx config (handles React Router)
COPY nginx-spa.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
