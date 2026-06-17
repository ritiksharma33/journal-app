const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function seed() {
  try {
    // Create test user
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await prisma.user.create({
      data: {
        email: 'test@journal.app',
        passwordHash: hashedPassword,
        name: 'Test User',
        settings: {
          create: {}
        }
      }
    });

    console.log(`✅ Created test user: ${user.email}`);

    // Create sample journals
    const journals = await prisma.journal.createMany({
      data: [
        {
          userId: user.id,
          name: 'My Daily Diary',
          type: 'DAILY_DIARY',
          coverColor: '#8B7355'
        },
        {
          userId: user.id,
          name: 'Rap Book',
          type: 'RAP_BOOK',
          coverColor: '#1a1a2e'
        },
        {
          userId: user.id,
          name: 'Idea Dump',
          type: 'IDEA_DUMP',
          coverColor: '#e8e0d0'
        }
      ]
    });

    console.log(`✅ Created ${journals.count} journals`);

    console.log('\n🎯 Test user credentials:');
    console.log('📧 Email: test@journal.app');
    console.log('🔑 Password: password123');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seed();