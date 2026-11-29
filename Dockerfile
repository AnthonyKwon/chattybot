# use alpine 3.24 as image base
FROM alpine:3.24.4

# install Node.js and NPM to build and run chattybot
RUN apk add --no-cache nodejs npm

# copy whole repository (without excluded files) inside image
WORKDIR /opt/app
COPY ./ ./

# install NPM dependencies and build the chattybot
RUN npm ci && npm run build

# delete all typescript sources to trim image size
RUN rm -r /opt/app/src /opt/app/global.d.ts /opt/app/tsconfig.json

# uninstall NPM which is build-time only dependency
RUN apk del npm

ENTRYPOINT ["/usr/bin/node", "/opt/app/pre-check.js"]
