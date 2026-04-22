# ── Build stage ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

ARG VITE_KEYCLOAK_URL=http://localhost:8081
ARG VITE_KEYCLOAK_REALM=Gestion_du_Production
ARG VITE_KEYCLOAK_CLIENT_ID=ClientGP

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# Export ARGs as ENV so Vite picks them up during the build
ENV VITE_KEYCLOAK_URL=$VITE_KEYCLOAK_URL \
    VITE_KEYCLOAK_REALM=$VITE_KEYCLOAK_REALM \
    VITE_KEYCLOAK_CLIENT_ID=$VITE_KEYCLOAK_CLIENT_ID

RUN npm run build

# ── Serve stage ──────────────────────────────────────────────────────────────
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
