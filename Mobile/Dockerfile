# Use node base image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source files
COPY . .

# Expose Metro bundler and web ports
EXPOSE 8081 19000

# Start Expo dev server in Tunnel mode for seamless mobile access
CMD ["npx", "expo", "start", "--tunnel"]
