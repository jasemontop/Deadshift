FROM node:24-alpine
WORKDIR /app
COPY server.mjs service.mjs schema.sql index.html ./
RUN mkdir -p /data && chown node:node /data
ENV PORT=3000 DEADSHIFT_DB=/data/deadshift.sqlite
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
