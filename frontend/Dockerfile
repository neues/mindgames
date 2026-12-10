ARG NODE_VERSION=26
FROM node:${NODE_VERSION}-alpine AS builder
RUN npm install -g corepack
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app/frontend
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
COPY --from=credits CREDITS.md /app/CREDITS.md
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
ARG VITE_SOCIAL_LINK
ENV VITE_SOCIAL_LINK=$VITE_SOCIAL_LINK
# Multi-line HTML; base64-encoded in deploy-frontend and decoded here
ARG VITE_SOCIAL_LINK_TEXT_B64
ARG VITE_SOCIAL_LINK_BUTTON_TEXT
ENV VITE_SOCIAL_LINK_BUTTON_TEXT=$VITE_SOCIAL_LINK_BUTTON_TEXT
ARG VITE_EXTERNAL_AUTH_USER_SETTINGS_URL
ENV VITE_EXTERNAL_AUTH_USER_SETTINGS_URL=$VITE_EXTERNAL_AUTH_USER_SETTINGS_URL
RUN export VITE_SOCIAL_LINK_TEXT="$(printf '%s' "$VITE_SOCIAL_LINK_TEXT_B64" | base64 -d)" && pnpm build

FROM node:${NODE_VERSION}-alpine
WORKDIR /app/frontend
COPY --from=builder /app/frontend/.output ./.output
COPY --from=builder /app/frontend/package.json ./package.json
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]