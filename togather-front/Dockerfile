# syntax=docker/dockerfile:1.7
FROM node:24-alpine AS build
WORKDIR /workspace
RUN npm install --global pnpm@11.20.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Only public build settings. Server API keys must never be build arguments.
ENV VITE_API_BASE_URL=/api
ARG VITE_KAKAO_MAP_KEY
ENV VITE_KAKAO_MAP_KEY=${VITE_KAKAO_MAP_KEY}
ARG VITE_GOOGLE_OAUTH_CLIENT_ID
ENV VITE_GOOGLE_OAUTH_CLIENT_ID=${VITE_GOOGLE_OAUTH_CLIENT_ID}
ARG VITE_KAKAO_OAUTH_CLIENT_ID
ENV VITE_KAKAO_OAUTH_CLIENT_ID=${VITE_KAKAO_OAUTH_CLIENT_ID}
ARG VITE_NAVER_OAUTH_CLIENT_ID
ENV VITE_NAVER_OAUTH_CLIENT_ID=${VITE_NAVER_OAUTH_CLIENT_ID}
RUN pnpm test:run && pnpm build

FROM nginx:stable-alpine@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3
COPY --from=build /workspace/dist/ /usr/share/nginx/html/
COPY deploy/nginx/nginx.conf /etc/nginx/nginx.conf
COPY deploy/nginx/upstream.conf /etc/nginx/conf.d/00-upstream.conf
COPY deploy/nginx/locations.conf /etc/nginx/togather/locations.conf
COPY deploy/nginx/http.conf.template deploy/nginx/https.conf.template /opt/togather/nginx/
COPY deploy/nginx/40-togather-config.sh /docker-entrypoint.d/40-togather-config.sh
RUN chmod 755 /docker-entrypoint.d/40-togather-config.sh
ENV SITE_DOMAIN=sbsg-church.site TLS_ENABLED=false
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1
EXPOSE 80 443
