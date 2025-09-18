# Production-ready Dockerfile for Next.js app with better-sqlite3
FROM node:18-alpine AS base
ENV NODE_ENV=production
WORKDIR /app

# Install system deps needed by better-sqlite3
RUN apk add --no-cache python3 make g++

# Separate deps install to leverage caching
COPY package.json package-lock.json* .npmrc* ./
RUN npm ci --omit=dev

# Copy source
COPY . .

# Build
RUN npm run build

# Expose port
EXPOSE 3000

# Default data directory (mount a volume in production)
ENV DATA_DIR=/app/data
RUN mkdir -p /app/data && chown -R node:node /app/data

USER node
CMD ["npm","start"]

