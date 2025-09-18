import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Seeding database...');
  
  // Create test users
  const hashedPassword = await bcrypt.hash('Test123!@#', 12);
  
  const testUser1 = await prisma.user.upsert({
    where: { email: 'test1@taskmaster.com' },
    update: {},
    create: {
      email: 'test1@taskmaster.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Doe',
      role: 'MEMBER',
      isActive: true
    }
  });
  
  const testUser2 = await prisma.user.upsert({
    where: { email: 'test2@taskmaster.com' },
    update: {},
    create: {
      email: 'test2@taskmaster.com',
      password: hashedPassword,
      firstName: 'Jane',
      lastName: 'Smith',
      role: 'MANAGER',
      isActive: true
    }
  });
  
  // Create a test team
  const team = await prisma.team.create({
    data: {
      name: 'Development Team',
      description: 'Main development team for TaskMaster Pro',
      owner: {
        connect: { id: testUser1.id }
      },
      members: {
        create: [
          {
            userId: testUser1.id,
            role: 'LEADER'
          },
          {
            userId: testUser2.id,
            role: 'MEMBER'
          }
        ]
      }
    }
  });
  
  // Create sample tasks
  await prisma.task.createMany({
    data: [
      {
        title: 'Setup project structure',
        description: 'Initialize the project with proper folder structure',
        status: 'DONE',
        priority: 'HIGH',
        creatorId: testUser1.id,
        teamId: team.id,
        completedAt: new Date()
      },
      {
        title: 'Implement authentication',
        description: 'Add JWT authentication with refresh tokens',
        status: 'IN_PROGRESS',
        priority: 'URGENT',
        creatorId: testUser1.id,
        assigneeId: testUser2.id,
        teamId: team.id
      },
      {
        title: 'Write unit tests',
        description: 'Add comprehensive unit tests for all services',
        status: 'TODO',
        priority: 'MEDIUM',
        creatorId: testUser2.id,
        teamId: team.id,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
      }
    ]
  });
  
  console.log('✅ Database seeded successfully!');
}

seed()
  .catch((error) => {
    console.error('Error seeding database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });