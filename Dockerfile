# The hub and every subject, served as static files. No build step beyond listing them: nginx serves the repo
# (minus tests, narration tooling and docs; see .dockerignore) plus the offline-files.txt lists that
# offline-files.mjs writes for the hub's "Save offline".
FROM node:22-alpine AS files
WORKDIR /site
COPY . .
RUN rm nginx.conf && node offline-files.mjs && rm offline-files.mjs

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=files /site /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
