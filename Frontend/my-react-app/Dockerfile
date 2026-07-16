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

# Expose port
EXPOSE 5173

# Start the dev server (host binding configured in vite.config.ts)
CMD ["npm", "run", "dev"]
