# ---------- Stage 1: build the static site ----------
FROM node:22-alpine AS build
WORKDIR /app

# pnpm, at the version pinned in package.json ("packageManager")
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

# Dependencies first (cached unless package.json or the lockfile change)
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Source code last
COPY . .

# Baked into the JS at build time (the browser calls this URL)
ARG VITE_API_URL=http://localhost:8090
ENV VITE_API_URL=$VITE_API_URL
RUN pnpm build

# ---------- Stage 2: serve the files with nginx ----------
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80