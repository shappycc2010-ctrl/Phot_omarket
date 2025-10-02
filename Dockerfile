# Build stage
FROM node:18-alpine AS build
WORKDIR /app
COPY frontend/package.json frontend/
COPY frontend/build-flashy.js frontend/
RUN npm install --prefix frontend
COPY frontend frontend
RUN npm run build --prefix frontend

# Final stage
FROM node:18-alpine
WORKDIR /app
COPY backend/package.json backend/
RUN npm install --prefix backend --production
COPY backend backend
COPY --from=build /app/frontend/build frontend/build

WORKDIR /app/backend
EXPOSE 3000
CMD ["node","server.js"]
