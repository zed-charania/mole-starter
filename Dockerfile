FROM node:20-slim

WORKDIR /app

COPY package*.json ./
COPY packages/*/package*.json ./packages/

RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["node", "dist/index.js"]
