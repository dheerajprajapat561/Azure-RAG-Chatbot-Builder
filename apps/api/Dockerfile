# Node.js
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Build the application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY . .

# Build
RUN npm install -g pnpm
RUN pnpm --filter @rag-chatbot/api build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 expressjs

# Copy built application
COPY --from=builder --chown=expressjs:nodejs /app/apps/api/dist ./dist
COPY --from=builder --chown=expressjs:nodejs /app/apps/api/package.json ./package.json
COPY --from=deps --chown=expressjs:nodejs /app/node_modules ./node_modules

USER expressjs

EXPOSE 5000

ENV PORT 5000

CMD ["node", "dist/index.js"]
