# Build from the repo root:
#   docker build -f apps/server/Dockerfile -t papero-server .
# Server:  docker run --env-file apps/server/.env.production papero-server
# Worker:  docker run --env-file apps/server/.env.production papero-server npm run start:worker
FROM node:24

WORKDIR /usr/src/app

COPY package.json package-lock.json ./
COPY apps/server/package.json apps/server/
RUN npm ci --workspace server --include-workspace-root

COPY apps/server apps/server
RUN npm run build --workspace server

# Set after install and build, because those steps need dev dependencies.
ENV NODE_ENV=production
WORKDIR /usr/src/app/apps/server
EXPOSE 3000
CMD ["npm", "run", "start:server"]
