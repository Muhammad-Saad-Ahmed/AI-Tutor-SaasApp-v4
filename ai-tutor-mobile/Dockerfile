FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
# Install with legacy-peer-deps to avoid conflict in newer node versions if any
RUN npm install

COPY . .

EXPOSE 8081

# Web proxy for Docker networking
ENV EXPO_PACKAGER_PROXY_URL=http://localhost:8081

CMD ["npx", "expo", "start", "--web", "--port", "8081", "--non-interactive"]
