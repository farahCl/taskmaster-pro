#!/bin/bash
# Database initialization and migration script (as per dossier page 5)

echo "🗄️  Initializing TaskMaster Pro database..."

# Load environment variables
if [ -f .env ]; then
  export $(cat .env | grep -v '^#' | xargs)
fi

# Check if PostgreSQL is running
if ! pg_isready -h localhost -p 5432; then
  echo "❌ PostgreSQL is not running. Please start it first."
  exit 1
fi

# Create database if it doesn't exist
echo "Creating database..."
createdb taskmaster_prod 2>/dev/null || echo "Database already exists"

# Run Prisma migrations
echo "Running Prisma migrations..."
npx prisma migrate deploy

# Generate Prisma client
echo "Generating Prisma client..."
npx prisma generate

# Seed initial data (optional)
echo "Seeding initial data..."
npx prisma db seed

echo "✅ Database initialization complete!"