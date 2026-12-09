FROM node:26.13.0-trixie AS build
WORKDIR /app

# Dependencies first so this layer stays cached until the lockfile changes
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

RUN npm prune --omit=dev

FROM node:26.13.0-trixie-slim
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

RUN mkdir data && chown node:node data

USER node
EXPOSE 3000
CMD ["npm", "run", "start:prod"]
