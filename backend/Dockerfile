FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Copy prisma directory
COPY prisma ./prisma/

# Install dependencies without running prepare script
RUN npm install --ignore-scripts

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

EXPOSE 3001

CMD ["npm", "start"]