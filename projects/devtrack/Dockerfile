FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY projects/devtrack/package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY projects/devtrack/src ./src
COPY projects/devtrack/scripts ./scripts
EXPOSE 5000
CMD ["npm", "start"]
