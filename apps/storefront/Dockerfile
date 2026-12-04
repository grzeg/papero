# Budowa z katalogu głównego repo:
#   docker build -f apps/storefront/Dockerfile \
#     --build-arg VENDURE_SHOP_API_URL=https://example.com/shop-api -t papero-storefront .
# Next.js w czasie budowy pobiera dane z Shop API, więc adres musi działać.
FROM node:24

WORKDIR /usr/src/app

COPY package.json package-lock.json ./
COPY apps/storefront/package.json apps/storefront/
RUN npm ci --workspace storefront --include-workspace-root

COPY apps/storefront apps/storefront

ARG VENDURE_SHOP_API_URL
ARG VENDURE_CHANNEL_TOKEN=__default_channel__
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3001
ARG NEXT_PUBLIC_SITE_NAME=Papero
ENV VENDURE_SHOP_API_URL=$VENDURE_SHOP_API_URL \
    VENDURE_CHANNEL_TOKEN=$VENDURE_CHANNEL_TOKEN \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_SITE_NAME=$NEXT_PUBLIC_SITE_NAME \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build --workspace storefront

# PAYLOAD_SECRET, PAYLOAD_DATABASE_URL i REVALIDATION_SECRET podaj przy uruchomieniu.
ENV NODE_ENV=production
WORKDIR /usr/src/app/apps/storefront
EXPOSE 3000
CMD ["npm", "run", "start"]
