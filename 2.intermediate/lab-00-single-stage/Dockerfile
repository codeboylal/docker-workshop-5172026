# ╔══════════════════════════════════════════════════════════════════════════════╗
# ║  SINGLE-STAGE BUILD (The "Bloated" Approach)                                 ║
# ║                                                                              ║
# ║  Why this is a problem for Frontend Apps:                                    ║
# ║    1. Massive Size: The final image is ~1GB because it includes Node.js,     ║
# ║       npm, source code, and node_modules which the browser doesn't need.     ║
# ║    2. Security Risk: You are shipping your raw source code and build tools   ║
# ║       to production, increasing the attack surface area.                     ║
# ║    3. Performance: The container runs a heavy Node server just to serve static║
# ║       HTML/JS files, instead of using a lightweight web server like Nginx.   ║
# ╚══════════════════════════════════════════════════════════════════════════════╝

# Everything happens in one single environment. 
# We are stuck using Node.js for the final production image because we need it to build.
FROM node:20-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package files FIRST to leverage Docker layer caching for dependencies
COPY package.json ./

# Install dependencies (includes devDependencies needed for the build)
RUN npm install

# Copy the rest of the source files
COPY build.js ./
COPY config.json ./

# Run the build script — generates the dist/ folder
RUN npm run build

# --- THE CRITICAL FLAW FOR STUDENTS TO SEE ---
# In a single-stage build, everything above this line is trapped in the final image.
# Your source code, npm cache, and node_modules are all shipping to production!

# Document the port your production preview server will use
EXPOSE 3000

# We have to use a Node-based tool (like 'serve') to host the static files, 
# rather than passing the raw HTML to a dedicated web server like Nginx.
RUN npm install -g serve
CMD ["serve", "-s", "dist", "-p", "3000"]