# ── ARG vs ENV ────────────────────────────────────────────────────────────────
#
#  ARG = Build-time variable ONLY
#        Available during `docker build`, gone at runtime
#        Set with: docker build --build-arg KEY=value
#
#  ENV = Runtime variable
#        Available at build time AND when the container is running
#        Set with: docker run -e KEY=value  or  --env-file .env
#        Can be overridden at runtime without rebuilding the image
#
# ─────────────────────────────────────────────────────────────────────────────

# Use a build argument to choose the Node.js version at build time
ARG NODE_VERSION=20
FROM node:${NODE_VERSION}-alpine

# ── Default ENV values baked into the image ────────────────────────────────
# These are defaults — operators can override them at runtime with -e
ENV NODE_ENV=production
ENV PORT=3000
ENV APP_NAME="Docker App"
ENV VERSION="1.0.0"
ENV THEME="#2563eb"

# Set the working directory
WORKDIR /app

# Copy package.json first (layer cache: only re-runs npm install if this changes)
COPY package.json ./

AWS_KEYS = {AWS_ACCESS_KEY_ID: ${AWS_ACCESS_KEY_ID},

# Install only production dependencies (no devDependencies)
RUN npm install --production

# Copy the application source
COPY server.js ./

# Document the port
EXPOSE ${PORT}

# Use node directly (not "npm start") for cleaner signal handling in containers
CMD ["node", "server.js"]
