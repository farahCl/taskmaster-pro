#!/bin/bash
# Build script for Docker deployment (as per dossier page 33)

echo "🚀 Building TaskMaster Pro for Docker deployment..."

# Build backend
echo "Building backend..."
cd backend
npm run build
cd ..

# Build frontend
echo "Building frontend..."
cd frontend
npm run build
cd ..

# Build Docker images
echo "Building Docker images..."
docker-compose build

echo "✅ Build complete! Run 'docker-compose up' to start."