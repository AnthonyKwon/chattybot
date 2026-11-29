# use alpine 3.24.4 with node 24.22.3 as base
FROM alpine:3.24.4 AS base
RUN apk add --no-cache nodejs
WORKDIR /opt/app


# create builder from base
FROM base AS builder
RUN apk add --no-cache npm

# copy repository from host and build it
COPY ./ ./
RUN npm ci && npm run build

# remove devDependencies which are unused in docker image
RUN npm prune --omit=dev


# create actual bot runner from base
FROM base AS runner
COPY --from=builder /opt/app/node_modules ./node_modules
COPY --from=builder /opt/app/build ./build
COPY --from=builder /opt/app/assets ./assets
COPY --from=builder /opt/app/package.json ./
COPY --from=builder /opt/app/pre-check.js ./
COPY --from=builder /opt/app/LICENSE ./
ENTRYPOINT ["/usr/bin/node", "/opt/app/pre-check.js"]
