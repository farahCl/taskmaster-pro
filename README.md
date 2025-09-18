# TaskMaster Pro - Team Task Management System

## Overview
A modern full-stack task management application built with Node.js, React, and PostgreSQL.

## Tech Stack
- **Backend**: Node.js, TypeScript, Express, Prisma
- **Frontend**: React 19, TypeScript, Material-UI
- **Database**: PostgreSQL, Redis
- **DevOps**: Docker, GitHub Actions, Jest

## Quick Start
1. Clone the repository
2. Install dependencies: `npm install` in both backend and frontend
3. Set up environment variables
4. Run database migrations: `npx prisma db push`
5. Start backend: `npm run dev`
6. Start frontend: `npm start`

## Features
- User authentication and authorization
- Task creation, assignment, and tracking
- Real-time dashboard with statistics
- Responsive Material-UI interface
- Comprehensive testing suite
- Docker containerization
- CI/CD pipeline with GitHub Actions

## Project Structure
- `/backend` - Node.js API server
- `/frontend` - React application
- `/.github/workflows` - CI/CD configuration
- `/docs` - Additional documentation

## Testing
Run tests with `npm test` in the backend directory.

## Deployment
Use Docker Compose for local deployment:
```bash
docker-compose up -d