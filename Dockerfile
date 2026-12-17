FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY money.mjs duel-kit.mjs wagers.mjs duel.mjs simulation.mjs arena.mjs server.mjs movement.mjs realtime.mjs service.mjs supabase.mjs storage.mjs migrate.mjs leaderboard.sql schema.sql daily.json index.html *.png manifest.webmanifest ./
RUN mkdir -p /data && chown node:node /data
ENV PORT=3000 DEADSHIFT_DB=/data/deadshift.sqlite
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
