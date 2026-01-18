import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Начало заполнения справочников...');

  // Типы эмиссий
  await prisma.emissionType.upsert({
    where: { id: 1 },
    update: { name: 'Простые' },
    create: { id: 1, name: 'Простые' },
  });
  await prisma.emissionType.upsert({
    where: { id: 2 },
    update: { name: 'Привилегированные' },
    create: { id: 2, name: 'Привилегированные' },
  });
  const emissionTypesCount = await prisma.emissionType.count();
  console.log(`✅ Создано типов эмиссий: ${emissionTypesCount}`);

  // Типы держателей
  await prisma.holderType.upsert({
    where: { id: 1 },
    update: { name: 'Физическое лицо' },
    create: { id: 1, name: 'Физическое лицо' },
  });
  await prisma.holderType.upsert({
    where: { id: 2 },
    update: { name: 'Юридическое лицо' },
    create: { id: 2, name: 'Юридическое лицо' },
  });
  const holderTypesCount = await prisma.holderType.count();
  console.log(`✅ Создано типов держателей: ${holderTypesCount}`);

  // Статусы держателей
  await prisma.holderStatus.upsert({
    where: { id: 1 },
    update: { name: 'Активный' },
    create: { id: 1, name: 'Активный' },
  });
  await prisma.holderStatus.upsert({
    where: { id: 2 },
    update: { name: 'Неактивный' },
    create: { id: 2, name: 'Неактивный' },
  });
  const holderStatusesCount = await prisma.holderStatus.count();
  console.log(`✅ Создано статусов держателей: ${holderStatusesCount}`);

  // Регионы
  await prisma.holderDistrict.upsert({
    where: { id: 1 },
    update: { name: 'Кыргызстан' },
    create: { id: 1, name: 'Кыргызстан' },
  });
  await prisma.holderDistrict.upsert({
    where: { id: 2 },
    update: { name: 'Россия' },
    create: { id: 2, name: 'Россия' },
  });
  await prisma.holderDistrict.upsert({
    where: { id: 3 },
    update: { name: 'Казахстан' },
    create: { id: 3, name: 'Казахстан' },
  });
  const districtsCount = await prisma.holderDistrict.count();
  console.log(`✅ Создано регионов: ${districtsCount}`);

  // Типы операций транзакций
  const operations = [
    { code: 'SALE', name: 'Купля-продажа', group: 'transfer' },
    { code: 'DONATION', name: 'Дарение', group: 'transfer' },
    { code: 'INHERITANCE', name: 'Наследство', group: 'transfer' },
    { code: 'TRANSFER', name: 'Передача', group: 'transfer' },
    { code: 'EXCHANGE', name: 'Мена', group: 'transfer' },
    { code: 'NOMINEE_TRANSFER', name: 'Передача в номинальное держание', group: 'transfer' },
    { code: 'GRATUITOUS_TRANSFER', name: 'Безвозмездная передача', group: 'transfer' },
    { code: 'TRUST_MANAGEMENT', name: 'Доверительное управление', group: 'transfer' },
    { code: 'TRUST_MANAGEMENT_RETURN', name: 'Возврат из доверительного управления', group: 'transfer' },
    { code: 'LOCKING', name: 'Блокирование', group: 'blocking' },
    { code: 'UNBLOCKING', name: 'Снятие блокировки', group: 'blocking' },
    { code: 'ARREST', name: 'Арест', group: 'blocking' },
    { code: 'ARREST_REMOVAL', name: 'Снятие ареста', group: 'blocking' },
    { code: 'PLEDGE', name: 'Залог', group: 'pledge' },
    { code: 'UNPLEDGE', name: 'Снятие залога', group: 'pledge' },
    { code: 'PRIMARY_INPUT', name: 'Первичный ввод', group: 'emission' },
    { code: 'EMISSION', name: 'Эмиссия', group: 'emission' },
    { code: 'EMISSION_PLACEMENT', name: 'Размещение эмиссии', group: 'emission' },
  ];

  // Создать операции с фиксированными ID
  let operationId = 1;
  for (const op of operations) {
    // Проверить, существует ли операция с таким кодом
    const existing = await prisma.transactionOperation.findUnique({
      where: { code: op.code },
    });
    
    if (existing) {
      // Обновить существующую
      await prisma.transactionOperation.update({
        where: { code: op.code },
        data: { name: op.name, group: op.group },
      });
    } else {
      // Создать новую с следующим доступным ID
      // Найти максимальный ID среди всех операций
      const maxId = await prisma.transactionOperation.findFirst({
        orderBy: { id: 'desc' },
        select: { id: true },
      });
      const nextId = maxId ? maxId.id + 1 : operationId;
      
      await prisma.transactionOperation.create({
        data: {
          id: nextId,
          code: op.code,
          name: op.name,
          group: op.group,
        },
      });
    }
    operationId++;
  }
  const operationsCount = await prisma.transactionOperation.count();
  console.log(`✅ Создано типов операций: ${operationsCount}`);

  // Тестовый пользователь
  const bcrypt = await import('bcryptjs');
  const hashedPassword = await bcrypt.default.hash('admin123', 10);
  
  await prisma.user.upsert({
    where: { login: 'admin' },
    update: {},
    create: {
      login: 'admin',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
    },
  });
  console.log('✅ Создан тестовый пользователь: admin / admin123');

  console.log('🎉 Заполнение справочников завершено!');
}

main()
  .catch((e) => {
    console.error('❌ Ошибка при заполнении справочников:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });