import { PrismaClient } from '@prisma/client';
import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'path';

// Загрузить .env файл из корня проекта
const envPath = resolve(process.cwd(), '.env');
const result = dotenvConfig({ path: envPath });

// Загрузить DATABASE_URL
const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.error('❌ DATABASE_URL не найден в переменных окружения!');
  process.exit(1);
}

// Создать PrismaClient
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Начало заполнения пользователей...');

  // Тестовые пользователи
  const bcrypt = await import('bcryptjs');
  
  const testUsers = [
    {
      login: 'admin',
      password: 'admin123',
      firstName: 'Admin',
      lastName: 'User',
    },
    {
      login: 'manager',
      password: 'manager123',
      firstName: 'Manager',
      lastName: 'Test',
    },
    {
      login: 'operator',
      password: 'operator123',
      firstName: 'Operator',
      lastName: 'Test',
    },
    {
      login: 'viewer',
      password: 'viewer123',
      firstName: 'Viewer',
      lastName: 'Test',
    },
    {
      login: 'test',
      password: 'test123',
      firstName: 'Test',
      lastName: 'User',
    },
    {
      login: 'user1',
      password: 'user123',
      firstName: 'Иван',
      lastName: 'Иванов',
    },
    {
      login: 'user2',
      password: 'user123',
      firstName: 'Мария',
      lastName: 'Петрова',
    },
  ];

  for (const userData of testUsers) {
    const hashedPassword = await bcrypt.default.hash(userData.password, 10);
    
    await prisma.user.upsert({
      where: { login: userData.login },
      update: {},
      create: {
        login: userData.login,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
      },
    });
    console.log(`✅ Создан тестовый пользователь: ${userData.login} / ${userData.password}`);
  }
  
  const usersCount = await prisma.user.count();
  console.log(`✅ Всего создано пользователей: ${usersCount}`);

  console.log('🎉 Заполнение пользователей завершено!');
}

main()
  .catch((e) => {
    console.error('❌ Ошибка при заполнении пользователей:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });