import '@jest/globals';
import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Initialize Prisma client for tests
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/taskmaster_test'
    }
  }
});

// Suppress console.error in tests unless needed
if (process.env.NODE_ENV === 'test') {
  global.console.error = jest.fn();
}

// Add custom matchers if needed
expect.extend({
  // Add custom matchers here if needed
});

// Clean up after all tests
afterAll(async () => {
  await prisma.$disconnect();
});