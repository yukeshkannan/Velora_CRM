FROM node:18-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/ ./packages/
COPY apps/document-service/package.json ./apps/document-service/
RUN npm install
COPY apps/ ./apps/

FROM node:18-alpine
WORKDIR /app
COPY --from=builder --chown=node:node /app /app
RUN mkdir -p /app/apps/document-service/uploads && chown -R node:node /app/apps/document-service/uploads
USER node
WORKDIR /app/apps/document-service
EXPOSE 5007
CMD ["npm", "start"]
