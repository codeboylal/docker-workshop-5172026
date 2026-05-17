# ╔══════════════════════════════════════════════════════════════════════════════╗
# ║  PRODUCTION-GRADE BACKEND DOCKERFILE                                       ║
# ║  Practices used here:                                                      ║
# ║   • Multi-stage build (separate deps install from runtime)                 ║
# ║   • npm ci instead of npm install (reproducible, exact lock file)         ║
# ║   • --omit=dev (no devDependencies in prod image)                         ║
# ║   • Non-root user (security: don't run as root)                            ║
# ║   • SIGTERM handler in app code for graceful shutdown                      ║
# ╚══════════════════════════════════════════════════════════════════════════════╝

# ─── Stage 1: Install dependencies ───────────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

# Copy manifests — npm ci needs both package.json AND package-lock.json
COPY package.json ./

# npm install --omit=dev = install only production dependencies.
# In a real CI/CD pipeline with a lockfile, use: npm ci --omit=dev
# For this workshop, npm install is fine (no lockfile needed).
RUN npm install --omit=dev

# ─── Stage 2: Production runtime ─────────────────────────────────────────────
FROM node:20-alpine AS production

# Create a non-root system user and group
# Running as root inside a container is a security risk
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copy only the production node_modules from Stage 1
COPY --from=deps /app/node_modules ./node_modules

# Copy the application source code
COPY src/ ./src/
COPY package.json ./

# Change file ownership to the non-root user
RUN chown -R appuser:appgroup /app

# Switch to non-root user for all subsequent commands and at runtime
USER appuser

# Document the port (must match what Express listens on)
EXPOSE 5000

# Set production environment
ENV NODE_ENV=production

# Start the server using node directly (not npm start)
# Why: npm adds overhead and doesn't forward signals properly
CMD ["node", "src/index.js"]
