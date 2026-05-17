# Base image: nginx on Alpine Linux
FROM nginx:alpine

# We do NOT copy any files here.
# Instead, we'll mount the ./website folder at runtime using -v
# This lets us edit files on our host and see changes instantly.

# Document the port nginx listens on
EXPOSE 80

# The CMD is inherited from the nginx:alpine base image:
# CMD ["nginx", "-g", "daemon off;"]
