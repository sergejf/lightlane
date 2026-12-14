# Lightlane: one image that serves the built game and its API.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# PostHog's project key: public by nature, baked into the game's script. Empty = no usage counts are sent.
ARG VITE_POSTHOG_KEY=
ENV VITE_POSTHOG_KEY=$VITE_POSTHOG_KEY
RUN npm run build && npm run build:server

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
# the owner's tracks, loaded once into an empty database: see README "Saving and loading the data"
COPY seed/lightlane-content.jsonl ./seed/
USER node
EXPOSE 8080
CMD ["node", "dist-server/main.js"]
