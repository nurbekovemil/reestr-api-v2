import { PrismaClient } from '@prisma/client';
import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'path';
import * as fs from 'fs';
import * as path from 'path';
import { readDbfFile, parseDbfString, parseDbfNumber } from '../src/utils/dbf-reader';

// Загрузить .env файл
const envPath = resolve(process.cwd(), '.env');
dotenvConfig({ path: envPath });

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('❌ DATABASE_URL не найден в переменных окружения!');
  process.exit(1);
}

const prisma = new PrismaClient();

// Путь к старой базе данных
const OLD_DB_PATH = resolve(process.cwd(), 'prisma', 'old reestr database');
const DESCRIPTION_PATH = path.join(OLD_DB_PATH, 'description all database');

interface MigrationStats {
  emissionTypes: { created: number; skipped: number; errors: number };
  holderTypes: { created: number; skipped: number; errors: number };
  holderStatuses: { created: number; skipped: number; errors: number };
  holderDistricts: { created: number; skipped: number; errors: number };
  holderCategories: { created: number; skipped: number; errors: number };
  transactionOperations: { created: number; skipped: number; errors: number };
}

const stats: MigrationStats = {
  emissionTypes: { created: 0, skipped: 0, errors: 0 },
  holderTypes: { created: 0, skipped: 0, errors: 0 },
  holderStatuses: { created: 0, skipped: 0, errors: 0 },
  holderDistricts: { created: 0, skipped: 0, errors: 0 },
  holderCategories: { created: 0, skipped: 0, errors: 0 },
  transactionOperations: { created: 0, skipped: 0, errors: 0 },
};

function safeLog(message: string) {
  console.log(message);
}

function safeError(type: keyof MigrationStats, message: string) {
  console.error(`❌ [${type}] ${message}`);
  if (stats[type]) {
    stats[type].errors++;
  }
}

/**
 * Миграция типов эмиссий из RK14.DBF
 */
async function migrateEmissionTypes() {
  safeLog('\n📋 Миграция типов эмиссий (RK14)...');

  const rk14Path = path.join(DESCRIPTION_PATH, 'RK14.DBF');
  if (!fs.existsSync(rk14Path)) {
    safeError('emissionTypes', `Файл RK14.DBF не найден: ${rk14Path}`);
    return;
  }

  try {
    const records = await readDbfFile(rk14Path);

    safeLog(`   Найдено записей: ${records.length}`);

    for (const record of records) {
      try {
        const code = parseDbfNumber(record.R1401 || record.r1401);
        const name = parseDbfString(record.R1402 || record.r1402);

        if (!name || name.trim() === '') {
          continue;
        }

        const nameTrimmed = name.trim();
        const codeStr = code !== null ? String(code) : null;

        // Проверяем существование по коду или имени
        const existing = codeStr
          ? await prisma.emissionType.findFirst({
              where: { OR: [{ code: codeStr }, { name: nameTrimmed }] },
            })
          : await prisma.emissionType.findFirst({
              where: { name: nameTrimmed },
            });

        if (existing) {
          stats.emissionTypes.skipped++;
          continue;
        }

        // Создаем тип эмиссии
        await prisma.emissionType.create({
          data: {
            code: codeStr,
            name: nameTrimmed,
          },
        });

        stats.emissionTypes.created++;
        safeLog(`   ✅ ${codeStr ? `[${codeStr}] ` : ''}${nameTrimmed}`);
      } catch (error) {
        safeError('emissionTypes', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    safeLog(`   ✅ Создано: ${stats.emissionTypes.created}, Пропущено: ${stats.emissionTypes.skipped}, Ошибок: ${stats.emissionTypes.errors}`);
  } catch (error) {
    safeError('emissionTypes', `Ошибка чтения RK14.DBF: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция типов держателей
 * Создает базовые типы: "Физическое лицо" и "Юридическое лицо"
 * RK10.DBF содержит справочник регионов/районов, а не типы держателей
 */
async function migrateHolderTypes() {
  safeLog('\n📋 Миграция типов держателей...');

  try {
    // Базовые типы держателей
    const basicTypes = ['Физическое лицо', 'Юридическое лицо'];

    for (const typeName of basicTypes) {
      try {
        // Проверяем существование
        const existing = await prisma.holderType.findFirst({
          where: { name: typeName },
        });

        if (existing) {
          stats.holderTypes.skipped++;
          safeLog(`   ⏭️  ${typeName} (уже существует)`);
          continue;
        }

        // Создаем новый тип держателя
        await prisma.holderType.create({
          data: { name: typeName },
        });

        stats.holderTypes.created++;
        safeLog(`   ✅ ${typeName}`);
      } catch (error) {
        safeError('holderTypes', `Ошибка создания типа "${typeName}": ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('holderTypes', `Ошибка миграции типов держателей: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция статусов держателей из RK15.DBF
 */
async function migrateHolderStatuses() {
  safeLog('\n📋 Миграция статусов держателей (RK15)...');

  const rk15Path = path.join(DESCRIPTION_PATH, 'RK15.DBF');
  if (!fs.existsSync(rk15Path)) {
    safeError('holderStatuses', `Файл RK15.DBF не найден: ${rk15Path}`);
    return;
  }

  try {
    const records = await readDbfFile(rk15Path);

    safeLog(`   Найдено записей: ${records.length}`);

    for (const record of records) {
      try {
        const code = parseDbfNumber(record.R1501 || record.r1501);
        const name = parseDbfString(record.R1502 || record.r1502);

        if (!name || name.trim() === '') {
          continue;
        }

        const nameTrimmed = name.trim();
        const codeStr = code !== null ? String(code) : null;

        // Проверяем существование по коду или имени
        const existing = codeStr
          ? await prisma.holderStatus.findFirst({
              where: { OR: [{ code: codeStr }, { name: nameTrimmed }] },
            })
          : await prisma.holderStatus.findFirst({
              where: { name: nameTrimmed },
            });

        if (existing) {
          stats.holderStatuses.skipped++;
          continue;
        }

        // Создаем статус
        await prisma.holderStatus.create({
          data: {
            code: codeStr,
            name: nameTrimmed,
          },
        });

        stats.holderStatuses.created++;
        safeLog(`   ✅ ${codeStr ? `[${codeStr}] ` : ''}${nameTrimmed}`);
      } catch (error) {
        safeError('holderStatuses', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    safeLog(`   ✅ Создано: ${stats.holderStatuses.created}, Пропущено: ${stats.holderStatuses.skipped}, Ошибок: ${stats.holderStatuses.errors}`);
  } catch (error) {
    safeError('holderStatuses', `Ошибка чтения RK15.DBF: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция категорий акционеров из RK11.DBF
 */
async function migrateHolderCategories() {
  safeLog('\n📋 Миграция категорий акционеров (RK11)...');

  const rk11Path = path.join(DESCRIPTION_PATH, 'RK11.DBF');
  if (!fs.existsSync(rk11Path)) {
    safeError('holderCategories', `Файл RK11.DBF не найден: ${rk11Path}`);
    return;
  }

  try {
    const records = await readDbfFile(rk11Path);

    safeLog(`   Найдено записей: ${records.length}`);

    for (const record of records) {
      try {
        const code = parseDbfString(record.R1101 || record.r1101);
        const name = parseDbfString(record.R1102 || record.r1102);

        if (!code || !name || code.trim() === '' || name.trim() === '') {
          continue;
        }

        const codeTrimmed = code.trim();
        const nameTrimmed = name.trim();

        // Проверяем существование по коду
        const existing = await prisma.holderCategory.findUnique({
          where: { code: codeTrimmed },
        });

        if (existing) {
          stats.holderCategories.skipped++;
          continue;
        }

        // Создаем категорию
        await prisma.holderCategory.create({
          data: {
            code: codeTrimmed,
            name: nameTrimmed,
          },
        });

        stats.holderCategories.created++;
        safeLog(`   ✅ ${codeTrimmed}: ${nameTrimmed}`);
      } catch (error) {
        safeError('holderCategories', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    safeLog(`   ✅ Создано: ${stats.holderCategories.created}, Пропущено: ${stats.holderCategories.skipped}, Ошибок: ${stats.holderCategories.errors}`);
  } catch (error) {
    safeError('holderCategories', `Ошибка чтения RK11.DBF: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция подразделений из RK12.DBF
 */
async function migrateHolderDistricts() {
  safeLog('\n📋 Миграция подразделений (RK12)...');

  const rk12Path = path.join(DESCRIPTION_PATH, 'RK12.DBF');
  if (!fs.existsSync(rk12Path)) {
    safeLog('   ⚠️  Файл RK12.DBF не найден, пропускаем');
    return;
  }

  try {
    const records = await readDbfFile(rk12Path);

    safeLog(`   Найдено записей: ${records.length}`);

    for (const record of records) {
      try {
        // R1202 - название подразделения
        const name = parseDbfString(record.R1202 || record.r1202);

        if (!name || name.trim() === '') continue;

        const trimmedName = name.trim();

        // Проверяем существование
        const existing = await prisma.holderDistrict.findFirst({
          where: { name: trimmedName },
        });

        if (existing) {
          stats.holderDistricts.skipped++;
          continue;
        }

        // Создаем новое подразделение
        await prisma.holderDistrict.create({
          data: { name: trimmedName },
        });

        stats.holderDistricts.created++;
        safeLog(`   ✅ ${trimmedName}`);
      } catch (error) {
        safeError('holderDistricts', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('holderDistricts', `Ошибка чтения файла: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция операций транзакций
 * Создает базовые операции транзакций с кодами и группами (hardcoded)
 */
async function migrateTransactionOperations() {
  safeLog('\n📋 Миграция операций транзакций...');

  try {
    // Базовые операции транзакций (наши стандартные коды)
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

    for (const op of operations) {
      try {
        // Проверяем существование по коду
        const existing = await prisma.transactionOperation.findFirst({
          where: { code: op.code },
        });

        if (existing) {
          stats.transactionOperations.skipped++;
          safeLog(`   ⏭️  ${op.code}: ${op.name} (уже существует)`);
          continue;
        }

        // Создаем новую операцию
        await prisma.transactionOperation.create({
          data: {
            code: op.code,
            name: op.name,
            group: op.group,
          },
        });

        stats.transactionOperations.created++;
        safeLog(`   ✅ ${op.code}: ${op.name}`);
      } catch (error) {
        safeError('transactionOperations', `Ошибка создания операции "${op.code}": ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('transactionOperations', `Ошибка миграции операций транзакций: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Вывод статистики
 */
function printStats() {
  console.log('\n' + '='.repeat(60));
  console.log('📊 СТАТИСТИКА МИГРАЦИИ СПРАВОЧНИКОВ');
  console.log('='.repeat(60));

  console.log(`\n📋 Типы эмиссий:`);
  console.log(`   Создано: ${stats.emissionTypes.created}, Пропущено: ${stats.emissionTypes.skipped}, Ошибок: ${stats.emissionTypes.errors}`);

  console.log(`\n👥 Типы держателей:`);
  console.log(`   Создано: ${stats.holderTypes.created}, Пропущено: ${stats.holderTypes.skipped}, Ошибок: ${stats.holderTypes.errors}`);

  console.log(`\n📋 Статусы держателей:`);
  console.log(`   Создано: ${stats.holderStatuses.created}, Пропущено: ${stats.holderStatuses.skipped}, Ошибок: ${stats.holderStatuses.errors}`);

  console.log(`\n🏢 Подразделения:`);
  console.log(`   Создано: ${stats.holderDistricts.created}, Пропущено: ${stats.holderDistricts.skipped}, Ошибок: ${stats.holderDistricts.errors}`);

  console.log(`\n🏘️  Категории акционеров:`);
  console.log(`   Создано: ${stats.holderCategories.created}, Пропущено: ${stats.holderCategories.skipped}, Ошибок: ${stats.holderCategories.errors}`);

  console.log(`\n🔄 Операции транзакций:`);
  console.log(`   Создано: ${stats.transactionOperations.created}, Пропущено: ${stats.transactionOperations.skipped}, Ошибок: ${stats.transactionOperations.errors}`);

  console.log('\n' + '='.repeat(60));
}

/**
 * Главная функция
 */
async function main() {
  console.log('🚀 Начало миграции справочников из DBF в PostgreSQL...\n');

  try {
    // 1. Миграция справочников
    await migrateEmissionTypes();
    await migrateHolderTypes();
    await migrateHolderStatuses();
    await migrateHolderDistricts();
    await migrateHolderCategories();
    await migrateTransactionOperations();

    // Статистика
    printStats();

    console.log('\n🎉 Миграция справочников завершена!');
  } catch (error) {
    console.error('\n❌ Критическая ошибка:', error);
    printStats();
    throw error;
  }
}

main()
  .catch((e) => {
    console.error('❌ Ошибка при выполнении миграции:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
