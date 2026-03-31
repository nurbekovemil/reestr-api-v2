/**
 * Заполнение базы CDS только справочниками (без держателей, ценных бумаг, эмиссий, эмитентов).
 * Использует DATABASE_URL из .env — для загрузки в CDS укажите в .env URL базы reestr-api-v2-cds.
 *
 * Справочники: типы операций, регионы (подразделения), типы держателей, статусы держателей, типы эмиссии, категории акционеров.
 */

import { PrismaClient } from '@prisma/client';
import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'path';

const envPath = resolve(process.cwd(), '.env');
dotenvConfig({ path: envPath });

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('❌ DATABASE_URL не найден в .env');
  process.exit(1);
}

const prisma = new PrismaClient();

// --- Справочные данные (без чтения DBF) ---

const EMISSION_TYPES = [
  { code: '1', name: 'Простые' },
  { code: '2', name: 'Привилегированные' },
];

const HOLDER_TYPES = ['Физическое лицо', 'Юридическое лицо'];

const HOLDER_STATUSES = [
  { code: '1', name: 'Активный' },
  { code: '2', name: 'Заблокирован' },
  { code: '3', name: 'Исключён из реестра' },
  { code: '4', name: 'Умер' },
  { code: '5', name: 'Ликвидирован' },
];

const HOLDER_DISTRICTS = [
  'Иссык-Куль головное',
  'Кара-Кол  ГТС',
  'Чолпон-Атинское',
  'Ак-Суйское',
  'Джеты-Огузское',
  'Балыкчинское',
  'Иссык-Кульское ПМК',
  'Тонское отделение',
  'Ошское головное',
  'Ошская ГТС',
  'Сулюктинское отделение',
  'Араванское отделение',
  'Кара-Кульджинское отделение',
  'Баткенское отделение',
  'Узгенское отделение',
  'Наукатское отделение',
  'Ляйлякское отделение',
  'Кара-Суйское отделение',
  'Чон-Алайское отделение',
  'Ошский коммерческий центр',
  'Ошский обком профсоюза',
  'Алайское отделение',
  'Кадамжайское отделение',
  'Кызыл-Кийское отделение',
  'Ошский детсад № 21',
  'Чуйский филиал головное',
  'Аламудинское отделение',
  'Иссык-Атинское отделение',
  'Панфиловское отделение',
  'Кеминское отделение',
  'Сокулукское отделение',
  'Московское отделение',
  'Жайлыкское отделение',
  'Кантское отделение',
  'Чуй-Токмокское',
  'ЭТО',
  'ОКС',
  'ОМРИД',
  'АУП',
  'Отдел бухучета',
  'Международный отдел',
  'ДПР',
  'Отдел маркетинга и тарифов',
  'ЦТО',
  'Центр цифровых систем',
  'АУКС-ТТ',
  'АУКК',
  'ЛАЦ',
  'Цех Орбита',
  'ЦАСУ (ИВУ)',
  'ЦИ и КТ',
  'Расчетный участок',
  'ЭПУ',
  'Транспортный цех',
  'ВОХР',
  'Коммутаторный цех',
  'Прочие',
  'АХО',
  'Метрология',
  'НЦУ',
  'Производственная лаборатория',
  'Цех "Газета"',
  'Информация и перевод',
  'ЦЕХ № 11',
  'Производственный контроль',
  'Здравпункт',
  'Гостиница',
  'Учеьный пункт',
  'РПО РМТР головное',
  'РПО РМТР ТУРМ-2',
  'РПО РМТР ПМК-3',
  'РПО РМТР ТУРМ-1',
  'Департамент связи',
  'РК профсоюза связи',
  'Головное Нарынский филиал',
  'Ак-Талинское отделение',
  'Ат-Башинское отделение',
  'Кочкорское отделение',
  'Жумгальское отделение',
  'Головное Таласский филиал',
  'Бакай-Атинское отделение',
  'Кара-Буринское отделение',
  'Таласское отделение',
  'Центр воспитания и образования',
  'Национальное агенство связи',
  'ПСКФ "Сергек"',
  'Управление малой механизации',
  'Производственные мастерские',
  'ДОЦ "Бригантина"',
  'Пансионат "Гулькайыр"',
  'БРТУ',
  'Головное Жалал-Абадский филиал',
  'Кок-Жангакское отделение',
  'Майлуу-Сууйское отделение',
  'Ак-Сыйское отделение',
  'Базар-Коргонское отделение',
  'Ала-Букинское отделение',
  'Тогуз-Тороуское отделение',
  'Чаткальское отделение',
  'Таш-Кумырское отделение',
  'Сузакское отделение',
  'Ноокенское отделение',
  'Кара-Кульское отделение',
  'Токтогульское отделение',
  'Уч-Терекское отделение',
  'Манасское отделение',
  'БГТС',
  'Пенсионеры, Балбаков',
  'Тюпское отделение',
];

const HOLDER_CATEGORIES = [
  { code: '1', name: 'Физическое лицо – резидент' },
  { code: '2', name: 'Физическое лицо – нерезидент' },
  { code: '3', name: 'Юридическое лицо – резидент' },
  { code: '4', name: 'Юридическое лицо – нерезидент' },
];

const TRANSACTION_OPERATIONS = [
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

async function seedEmissionTypes() {
  console.log('📋 Типы эмиссии (emission_types)...');
  let created = 0;
  for (const row of EMISSION_TYPES) {
    const rows = await prisma.$queryRaw<{ id: number }[]>`SELECT id FROM emission_types WHERE name = ${row.name} LIMIT 1`;
    if (rows.length > 0) continue;
    await prisma.$executeRaw`INSERT INTO emission_types (name) VALUES (${row.name})`;
    created++;
    console.log(`   ✅ ${row.name}`);
  }
  console.log(`   Итого: создано ${created}\n`);
}

async function seedHolderTypes() {
  console.log('📋 Типы держателей (holder_types)...');
  let created = 0;
  for (const name of HOLDER_TYPES) {
    const existing = await prisma.holderType.findFirst({ where: { name } });
    if (existing) continue;
    await prisma.holderType.create({ data: { name } });
    created++;
    console.log(`   ✅ ${name}`);
  }
  console.log(`   Итого: создано ${created}\n`);
}

async function seedHolderStatuses() {
  console.log('📋 Статусы держателей (holder_statuses)...');
  let created = 0;
  for (const row of HOLDER_STATUSES) {
    const rows = await prisma.$queryRaw<{ id: number }[]>`SELECT id FROM holder_statuses WHERE name = ${row.name} LIMIT 1`;
    if (rows.length > 0) continue;
    await prisma.$executeRaw`INSERT INTO holder_statuses (name) VALUES (${row.name})`;
    created++;
    console.log(`   ✅ [${row.code}] ${row.name}`);
  }
  console.log(`   Итого: создано ${created}\n`);
}

async function seedHolderDistricts() {
  console.log('📋 Регионы / подразделения (holder_districts)...');
  let created = 0;
  for (const name of HOLDER_DISTRICTS) {
    const existing = await prisma.holderDistrict.findFirst({ where: { name } });
    if (existing) continue;
    await prisma.holderDistrict.create({ data: { name } });
    created++;
    console.log(`   ✅ ${name}`);
  }
  console.log(`   Итого: создано ${created}\n`);
}

async function seedHolderCategories() {
  console.log('📋 Категории акционеров (holder_categories)...');
  let created = 0;
  for (const row of HOLDER_CATEGORIES) {
    const existing = await prisma.holderCategory.findUnique({ where: { code: row.code } });
    if (existing) continue;
    await prisma.holderCategory.create({ data: { code: row.code, name: row.name } });
    created++;
    console.log(`   ✅ ${row.code}: ${row.name}`);
  }
  console.log(`   Итого: создано ${created}\n`);
}

async function seedTransactionOperations() {
  console.log('📋 Типы операций (transaction_operations)...');
  let created = 0;
  for (const row of TRANSACTION_OPERATIONS) {
    const existing = await prisma.transactionOperation.findUnique({ where: { code: row.code } });
    if (existing) continue;
    await prisma.transactionOperation.create({
      data: { code: row.code, name: row.name, group: row.group },
    });
    created++;
    console.log(`   ✅ ${row.code}: ${row.name}`);
  }
  console.log(`   Итого: создано ${created}\n`);
}

async function main() {
  console.log('🚀 Заполнение справочников для базы CDS (только справочники, без эмитентов/держателей/ЦБ/эмиссий)\n');
  console.log(`   DATABASE_URL: ${dbUrl.replace(/:[^:@]+@/, ':***@')}\n`);

  await seedEmissionTypes();
  await seedHolderTypes();
  await seedHolderStatuses();
  await seedHolderDistricts();
  await seedHolderCategories();
  await seedTransactionOperations();

  console.log('🎉 Справочники для CDS заполнены.');
}

main()
  .catch((e) => {
    console.error('❌ Ошибка:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
