# Base stage for common setup
FROM node:20-alpine AS base
WORKDIR /app

# Copy workspace metadata and packages
COPY package.json package-lock.json* ./
COPY packages/ ./packages/
COPY apps/gateway/package.json ./apps/gateway/


# Install dependencies globally (monorepo style)
RUN npm install

# Copy app source
COPY apps/gateway ./apps/gateway

# Production stage
FROM node:20-alpine
WORKDIR /app
COPY --from=base --chown=node:node /app /app
USER node

WORKDIR /app/apps/gateway
EXPOSE 5000
CMD ["npm", "start"]
