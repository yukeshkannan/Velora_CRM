FROM node:18-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/ ./packages/
COPY apps/task-service/package.json ./apps/task-service/
RUN npm install
COPY apps/ ./apps/

FROM node:18-alpine
WORKDIR /app
COPY --from=builder --chown=node:node /app /app
USER node
WORKDIR /app/apps/task-service
EXPOSE 5004
CMD ["npm", "start"]
