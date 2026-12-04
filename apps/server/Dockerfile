# Budowa z katalogu głównego repo:
#   docker build -f apps/server/Dockerfile -t papero-server .
# Serwer:  docker run --env-file apps/server/.env.production papero-server
# Worker:  docker run --env-file apps/server/.env.production papero-server npm run start:worker
FROM node:24

WORKDIR /usr/src/app

COPY package.json package-lock.json ./
COPY apps/server/package.json apps/server/
RUN npm ci --workspace server --include-workspace-root

COPY apps/server apps/server
RUN npm run build --workspace server

# Ustawione po instalacji i budowie, bo te kroki potrzebują zależności deweloperskich.
ENV NODE_ENV=production
WORKDIR /usr/src/app/apps/server
EXPOSE 3000
CMD ["npm", "run", "start:server"]
