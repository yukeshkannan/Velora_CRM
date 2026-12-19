# Build stage - Vite Client
FROM node:20-alpine AS builder
WORKDIR /app/apps/client

# Copy client manifest and install client dependencies only
COPY apps/client/package.json ./
RUN npm install --no-audit

# Copy client source code
COPY apps/client/ ./

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Production stage - Unprivileged Non-Root Nginx
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY --from=builder /app/apps/client/dist /usr/share/nginx/html

# Nginx config for Single Page Application and API Gateway proxying on unprivileged port 8080
RUN printf 'server {\n\
    listen 8080;\n\
    location / {\n\
        root /usr/share/nginx/html;\n\
        index index.html index.htm;\n\
        try_files $uri $uri/ /index.html;\n\
    }\n\
    location /api {\n\
        proxy_pass http://gateway:5000;\n\
        proxy_http_version 1.1;\n\
        proxy_set_header Upgrade $http_upgrade;\n\
        proxy_set_header Connection "upgrade";\n\
        proxy_set_header Host $host;\n\
        proxy_cache_bypass $http_upgrade;\n\
        proxy_set_header X-Real-IP $remote_addr;\n\
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n\
        proxy_set_header X-Forwarded-Proto $scheme;\n\
    }\n\
}\n' > /etc/nginx/conf.d/default.conf

USER nginx
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
