import { PrismaClient } from '@prisma/client';
import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'path';
import * as fs from 'fs';
import * as path from 'path';
import { readDbfFile, parseDbfDate, parseDbfNumber, parseDbfString } from '../src/utils/dbf-reader';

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
const EMITENTS_PATH = path.join(OLD_DB_PATH, 'emitents');

// Временные маппинги для связи старых и новых ID
const emitentFolderMap = new Map<string, number>(); // folderName → emitentId
const holderNameMap = new Map<string, number>(); // holderName (lowercase) → holderId
const emissionMap = new Map<string, number>(); // emitentId_type_nominal → emissionId

interface MigrationStats {
  emitents: { created: number; skipped: number; errors: number };
  emissions: { created: number; skipped: number; errors: number };
  holders: { created: number; skipped: number; errors: number };
  securities: { created: number; skipped: number; errors: number };
  blocks: { created: number; skipped: number; errors: number };
  pledges: { created: number; skipped: number; errors: number };
  transactions: { created: number; skipped: number; errors: number };
  incomingDocuments: { created: number; skipped: number; errors: number };
  certificates: { created: number; skipped: number; errors: number };
  dividends: { created: number; skipped: number; errors: number };
  dividendTransactions: { created: number; skipped: number; errors: number };
}

const stats: MigrationStats = {
  emitents: { created: 0, skipped: 0, errors: 0 },
  emissions: { created: 0, skipped: 0, errors: 0 },
  holders: { created: 0, skipped: 0, errors: 0 },
  securities: { created: 0, skipped: 0, errors: 0 },
  blocks: { created: 0, skipped: 0, errors: 0 },
  pledges: { created: 0, skipped: 0, errors: 0 },
  transactions: { created: 0, skipped: 0, errors: 0 },
  incomingDocuments: { created: 0, skipped: 0, errors: 0 },
  certificates: { created: 0, skipped: 0, errors: 0 },
  dividends: { created: 0, skipped: 0, errors: 0 },
  dividendTransactions: { created: 0, skipped: 0, errors: 0 },
};

function safeLog(message: string) {
  console.log(message);
}

function safeError(type: keyof MigrationStats, message: string) {
  console.error(`❌ [${type}] ${message}`);
  stats[type].errors++;
}

/**
 * Миграция эмитента из RK03.DBF
 */
async function migrateEmitent(folderName: string, folderPath: string): Promise<number | null> {
  const rk03Path = path.join(folderPath, 'RK03.DBF');
  if (!fs.existsSync(rk03Path)) {
    safeError('emitents', `Файл RK03.DBF не найден в папке ${folderName}`);
    return null;
  }

  try {
    const records = await readDbfFile(rk03Path);
    if (records.length === 0) {
      safeError('emitents', `Нет записей в RK03.DBF для ${folderName}`);
      return null;
    }

    // В RK03 должна быть только одна запись
    if (records.length > 1) {
      safeLog(`   ⚠️  В RK03.DBF для ${folderName} найдено ${records.length} записей, используем первую`);
    }

    const record = records[0]; // Берем первую (и единственную) запись

    // Маппинг полей RK03 → Emitent согласно структуре
    // R0301 - наименование эмитента (с50) → full_name
    const fullName = parseDbfString(record.R0301 || record.r0301) || folderName;
    // R0302 - номер государственной регистрации (с20) - можно использовать как shortName или idNumber
    const registrationNumber = parseDbfString(record.R0302 || record.r0302);
    // R0325 - идентификационный номер (c20)
    const idNumber = parseDbfString(record.R0325 || record.r0325) || registrationNumber;
    // R0329 - дата заключения договора (N8) → contract_date
    const contractDate = parseDbfDate(record.R0329 || record.r0329);
    // R0330 - Ф.И.О директора "Медина" (C30) → director_registrar (не используется в схеме, но можно сохранить в directorCompany)
    const directorRegistrar = parseDbfString(record.R0330 || record.r0330);
    // R0331 - Ф.И.О гл. бухгалтера эмитента (C30) → accountant (не используется в схеме)
    const accountant = parseDbfString(record.R0331 || record.r0331);
    // R0332 - Ф.И.О руководителя предприятия (C30) → director_company
    const directorCompany = parseDbfString(record.R0332 || record.r0332) || directorRegistrar;
    // R0305 - место нахождения (с60)
    const legalAddress = parseDbfString(record.R0305 || record.r0305);
    // R0306 - почтовый адрес (с60)
    const postalAddress = parseDbfString(record.R0306 || record.r0306);
    // R0307 - номер телефона (с20)
    const phoneNumber = parseDbfString(record.R0307 || record.r0307);
    // R0308 - наименование банка эмитента (с50)
    const bankName = parseDbfString(record.R0308 || record.r0308);
    // R0309 - счет в банке (с20)
    const bankAccount = parseDbfString(record.R0309 || record.r0309);
    // R0310 - размер уставного капитала (N11)
    const capital = parseDbfNumber(record.R0310 || record.r0310);

    // Создаем эмитента
    const emitent = await prisma.emitent.create({
      data: {
        fullName,
        shortName: undefined, // shortName не заполняется из RK03
        directorCompany,
        idNumber,
        legalAddress,
        postalAddress,
        phoneNumber,
        bankName,
        bankAccount,
        capital: capital !== null ? capital : undefined,
        contractDate,
      },
    });

    emitentFolderMap.set(folderName, emitent.id);
    stats.emitents.created++;
    safeLog(`   ✅ Emitent: ${fullName} (ID: ${emitent.id})`);
    return emitent.id;
  } catch (error) {
    safeError('emitents', `Ошибка миграции эмитента ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

/**
 * Миграция эмиссий из RK06.DBF (реестр выпусков акций)
 */
async function migrateEmissions(folderName: string, folderPath: string, emitentId: number) {
  const rk06Path = path.join(folderPath, 'RK06.DBF');
  if (!fs.existsSync(rk06Path)) {
    safeLog(`   ⚠️  Файл RK06.DBF не найден в папке ${folderName}, пропускаем миграцию эмиссий`);
    return;
  }

  try {
    const records = await readDbfFile(rk06Path);

    // Получаем типы эмиссий
    const emissionTypes = await prisma.emissionType.findMany();
    const ordinaryType = emissionTypes.find(t => t.name.toLowerCase().includes('прост'));
    const preferredType = emissionTypes.find(t => t.name.toLowerCase().includes('привилег'));

    if (emissionTypes.length === 0) {
      safeError('emissions', 'Не найдено типов эмиссий. Сначала запустите migrate-reference-data.ts');
      return;
    }

    const defaultType = ordinaryType || emissionTypes[0];

    // Создаем эмиссии из RK06
    for (const record of records) {
      try {
        // R0601 - номер выпуска
        const emissionNumber = parseDbfNumber(record.R0601 || record.r0601);
        // R0602 - идентификационный номер выпуска
        const regNumberRaw = parseDbfString(record.R0602 || record.r0602);
        // R0603 - название выпуска акций
        const emissionName = parseDbfString(record.R0603 || record.r0603);
        // R0604 - дата выпуска (эмиссии)
        const releaseDate = parseDbfDate(record.R0604 || record.r0604);
        // R0605 - тип акции (1-обычная, 2-привилегированная)
        const shareType = parseDbfNumber(record.R0605 || record.r0605);
        // R0606 - номинал выпуска акций
        const nominal = parseDbfNumber(record.R0606 || record.r0606);
        // R0607 или R0610 - количество размещенных акций (для startCount)
        const startCount = parseDbfNumber(record.R0607 || record.r0607 || record.R0610 || record.r0610) || 0;

        // Если номинал отсутствует или равен 0, используем 0 (не пропускаем)
        const finalNominal = nominal || 0;

        // Определяем тип эмиссии
        const isPreferred = shareType === 2;
        const emissionTypeId = isPreferred && preferredType ? preferredType.id : defaultType.id;

        // Генерируем regNumber если нет в данных
        let regNumber = regNumberRaw;
        if (!regNumber || regNumber.trim() === '') {
          if (emissionNumber !== null) {
            regNumber = `${folderName}-${emissionNumber}-${finalNominal}`;
          } else {
            regNumber = `${folderName}-${isPreferred ? 'preferred' : 'ordinary'}-${finalNominal}-${Date.now()}`;
          }
        }

        // Если номинал 0 или отсутствует, логируем но все равно создаем
        if (finalNominal === 0) {
          safeLog(`   ⚠️  Создаем эмиссию с номиналом 0: ${regNumber} (R0601: ${emissionNumber}, R0602: ${regNumberRaw || 'N/A'}, R0603: ${emissionName || 'N/A'})`);
        }

        // Создаем эмиссию (всегда создаем новую, не проверяем существование)
        try {
          const emission = await prisma.emission.create({
            data: {
              regNumber,
              nominal: finalNominal,
              startCount,
              count: 0, // остаток нераспределенных (будет рассчитан позже)
              releaseDate,
              typeId: emissionTypeId,
              emitentId,
            },
          });

          // Используем уникальный ключ с номером выпуска для маппинга
          // Это позволяет различать несколько эмиссий с одинаковым номиналом
          const emissionKey = emissionNumber !== null 
            ? `${emitentId}_${emissionNumber}_${finalNominal}_${isPreferred ? 'preferred' : 'ordinary'}`
            : `${emitentId}_${regNumber}`;
          emissionMap.set(emissionKey, emission.id);
          stats.emissions.created++;
          safeLog(`   ✅ Emission: ${regNumber} (номинал: ${finalNominal}, тип: ${isPreferred ? 'привилегированная' : 'обычная'}, выпуск: ${emissionNumber || 'N/A'}) (ID: ${emission.id})`);
        } catch (createError: any) {
          // Если ошибка уникальности regNumber, генерируем уникальный regNumber
          if (createError?.code === 'P2002' || createError?.message?.includes('Unique constraint')) {
            // Генерируем уникальный regNumber с timestamp
            const uniqueRegNumber = `${regNumber}-${Date.now()}`;
            try {
              const emission = await prisma.emission.create({
                data: {
                  regNumber: uniqueRegNumber,
                  nominal: finalNominal,
                  startCount,
                  count: 0,
                  releaseDate,
                  typeId: emissionTypeId,
                  emitentId,
                },
              });

              const emissionKey = emissionNumber !== null 
                ? `${emitentId}_${emissionNumber}_${finalNominal}_${isPreferred ? 'preferred' : 'ordinary'}`
                : `${emitentId}_${uniqueRegNumber}`;
              emissionMap.set(emissionKey, emission.id);
              stats.emissions.created++;
              safeLog(`   ✅ Emission: ${uniqueRegNumber} (номинал: ${finalNominal}, тип: ${isPreferred ? 'привилегированная' : 'обычная'}, выпуск: ${emissionNumber || 'N/A'}) (ID: ${emission.id}) [сгенерирован уникальный номер]`);
            } catch (retryError) {
              safeError('emissions', `Ошибка создания эмиссии с уникальным номером: ${retryError instanceof Error ? retryError.message : String(retryError)}`);
            }
          } else {
            throw createError; // Пробрасываем другие ошибки
          }
        }
      } catch (error) {
        safeError('emissions', `Ошибка обработки записи эмиссии: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('emissions', `Ошибка чтения RK06.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция держателей из RK02.DBF
 */
async function migrateHolders(folderName: string, folderPath: string) {
  const rk02Path = path.join(folderPath, 'RK02.DBF');
  if (!fs.existsSync(rk02Path)) {
    return;
  }

  try {
    const records = await readDbfFile(rk02Path);

    // Получаем справочники
    const holderTypes = await prisma.holderType.findMany();
    const holderStatuses = await prisma.holderStatus.findMany();
    const holderDistricts = await prisma.holderDistrict.findMany();
    const holderCategories = await prisma.holderCategory.findMany();

    // Дедупликация по ФИО
    const holdersMap = new Map<string, any>();

    for (const record of records) {
      const name = parseDbfString(record.R0202 || record.r0202);
      if (!name || name.trim() === '') continue;

      const key = name.trim().toLowerCase();

      if (!holdersMap.has(key)) {
        // Маппинг полей RK02 → Holder
        const holderTypeCode = parseDbfNumber(record.R0208 || record.r0208);
        const statusCode = parseDbfNumber(record.R0225 || record.r0225);
        const districtCode = parseDbfNumber(record.R0219 || record.r0219);
        const categoryCode = parseDbfString(record.R0218 || record.r0218);

        let holderType = holderTypes[0];
        if (holderTypeCode !== null && holderTypes.length > 0) {
          // 1 - физ, 2 - юр
          const index = Math.min(holderTypeCode - 1, holderTypes.length - 1);
          if (index >= 0) {
            holderType = holderTypes[index] || holderTypes[0];
          }
        }

        let status = null;
        if (statusCode !== null && holderStatuses.length > 0) {
          const index = Math.min(statusCode - 1, holderStatuses.length - 1);
          if (index >= 0) {
            status = holderStatuses[index];
          }
        }

        let district = null;
        if (districtCode !== null && holderDistricts.length > 0) {
          const index = Math.min(districtCode - 1, holderDistricts.length - 1);
          if (index >= 0) {
            district = holderDistricts[index];
          }
        }

        // Находим категорию по коду
        let category = null;
        if (categoryCode && categoryCode.trim() !== '') {
          category = holderCategories.find(c => c.code === categoryCode.trim());
        }

        holdersMap.set(key, {
          name: name.trim(),
          inn: parseDbfString(record.R0210  || record.R0210 ),
          typeId: holderType.id,
          statusId: status?.id,
          districtId: district?.id,
          categoryId: category?.id,
          legalAddress: parseDbfString(record.R0205 || record.r0205),
          actualAddress: parseDbfString(record.R0206 || record.r0206),
          passportType: parseDbfString(record.R0207 || record.r0207),
          passportNumber: parseDbfString(record.R0209 || record.r0209),
          passportAgency: parseDbfString(record.R0211 || record.r0211),
          phoneNumber: parseDbfString(record.R0216 || record.r0216),
          email: parseDbfString(record.R0220 || record.r0220),
        });
      }
    }

    // Создаем держателей
    for (const [key, holderData] of holdersMap) {
      try {
        // Проверяем существование по ФИО
        const existing = await prisma.holder.findFirst({
          where: { name: holderData.name },
        });

        if (existing) {
          holderNameMap.set(key, existing.id);
          stats.holders.skipped++;
          continue;
        }

        const holder = await prisma.holder.create({
          data: holderData,
        });

        holderNameMap.set(key, holder.id);
        stats.holders.created++;
      } catch (error) {
        safeError('holders', `Ошибка создания держателя ${holderData.name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('holders', `Ошибка чтения RK02.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Создание недостающих эмиссий на основе данных из RK02.DBF
 * Если у держателя есть акции, значит должна быть соответствующая эмиссия
 */
async function ensureEmissionsFromRK02(folderName: string, folderPath: string, emitentId: number) {
  const rk02Path = path.join(folderPath, 'RK02.DBF');
  if (!fs.existsSync(rk02Path)) {
    return;
  }

  try {
    const records = await readDbfFile(rk02Path);

    // Получаем типы эмиссий
    const emissionTypes = await prisma.emissionType.findMany();
    const ordinaryType = emissionTypes.find(t => t.name.toLowerCase().includes('прост'));
    const preferredType = emissionTypes.find(t => t.name.toLowerCase().includes('привилег'));

    if (!ordinaryType || !preferredType) {
      safeError('emissions', 'Не найдены типы эмиссий (Простые или Привилегированные)');
      return;
    }

    // Собираем уникальные номиналы для обычных и привилегированных акций
    const ordinaryNominals = new Set<number>();
    const preferredNominals = new Set<number>();

    for (const record of records) {
      // Обычные акции
      const ordinaryQuantity = parseDbfNumber(record.R0221 || record.r0221) || 0;
      const ordinaryNominalTotal = parseDbfNumber(record.R0238 || record.r0238);
      
      if (ordinaryQuantity > 0) {
        // Вычисляем номинал одной акции (может быть 0)
        const nominalPerShare = ordinaryNominalTotal !== null && ordinaryQuantity > 0 
          ? ordinaryNominalTotal / ordinaryQuantity 
          : 0;
        // Добавляем номинал, даже если он равен 0 (если у держателя есть акции, должна быть эмиссия)
        ordinaryNominals.add(nominalPerShare);
      }

      // Привилегированные акции
      const preferredQuantity = parseDbfNumber(record.R0222 || record.r0222) || 0;
      const preferredNominalTotal = parseDbfNumber(record.R0239 || record.r0239);
      
      if (preferredQuantity > 0) {
        // Вычисляем номинал одной акции (может быть 0)
        const nominalPerShare = preferredNominalTotal !== null && preferredQuantity > 0 
          ? preferredNominalTotal / preferredQuantity 
          : 0;
        // Добавляем номинал, даже если он равен 0 (если у держателя есть акции, должна быть эмиссия)
        preferredNominals.add(nominalPerShare);
      }
    }

    // Создаем эмиссии для обычных акций, если их еще нет
    for (const nominal of ordinaryNominals) {
      const existing = await prisma.emission.findFirst({
        where: {
          emitentId,
          nominal,
          typeId: ordinaryType.id,
        },
      });

      if (!existing) {
        const regNumber = `${folderName}-ordinary-${nominal}-${Date.now()}`;
        try {
          await prisma.emission.create({
            data: {
              regNumber,
              nominal,
              startCount: 0,
              count: 0,
              releaseDate: null,
              typeId: ordinaryType.id,
              emitentId,
            },
          });
          stats.emissions.created++;
          safeLog(`   ✅ Создана эмиссия для обычных акций (номинал: ${nominal}, эмитент: ${emitentId})`);
        } catch (error) {
          safeError('emissions', `Ошибка создания эмиссии: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }

    // Создаем эмиссии для привилегированных акций, если их еще нет
    for (const nominal of preferredNominals) {
      const existing = await prisma.emission.findFirst({
        where: {
          emitentId,
          nominal,
          typeId: preferredType.id,
        },
      });

      if (!existing) {
        const regNumber = `${folderName}-preferred-${nominal}-${Date.now()}`;
        try {
          await prisma.emission.create({
            data: {
              regNumber,
              nominal,
              startCount: 0,
              count: 0,
              releaseDate: null,
              typeId: preferredType.id,
              emitentId,
            },
          });
          stats.emissions.created++;
          safeLog(`   ✅ Создана эмиссия для привилегированных акций (номинал: ${nominal}, эмитент: ${emitentId})`);
        } catch (error) {
          safeError('emissions', `Ошибка создания эмиссии: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
  } catch (error) {
    safeError('emissions', `Ошибка чтения RK02.DBF для создания эмиссий ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция ценных бумаг из RK02.DBF
 * Обрабатывает обычные и привилегированные акции для всех держателей
 */
async function migrateSecurities(folderName: string, folderPath: string, emitentId: number) {
  const rk02Path = path.join(folderPath, 'RK02.DBF');
  if (!fs.existsSync(rk02Path)) {
    safeLog(`   ⚠️  Файл RK02.DBF не найден в папке ${folderName}, пропускаем миграцию ценных бумаг`);
    return;
  }

  try {
    const records = await readDbfFile(rk02Path);

    // Получаем типы эмиссий один раз (выносим из цикла)
    const emissionTypes = await prisma.emissionType.findMany();
    const ordinaryType = emissionTypes.find(t => t.name.toLowerCase().includes('прост'));
    const preferredType = emissionTypes.find(t => t.name.toLowerCase().includes('привилег'));

    if (!ordinaryType || !preferredType) {
      safeError('securities', 'Не найдены типы эмиссий (Простые или Привилегированные)');
      return;
    }

    for (const record of records) {
      try {
        const holderName = parseDbfString(record.R0202 || record.r0202);
        if (!holderName) continue;

        const holderKey = holderName.trim().toLowerCase();
        const holderId = holderNameMap.get(holderKey);

        if (!holderId) {
          continue; // Держатель не найден, пропускаем
        }

        // Обычные акции
        // R0221 - количество обычных акций
        const ordinaryQuantity = parseDbfNumber(record.R0221 || record.r0221) || 0;

        if (ordinaryQuantity > 0) {
          // Если у держателя есть обычные акции, ищем любую обычную эмиссию для этого эмитента
          const emission = await prisma.emission.findFirst({
            where: {
              emitentId,
              typeId: ordinaryType.id,
            },
            orderBy: { id: 'asc' }, // Берем первую (старейшую) эмиссию
          });

          if (!emission) {
            safeLog(`   ⚠️  Не найдена обычная эмиссия для эмитента ${emitentId}, пропускаем обычные акции держателя ${holderName}`);
            continue;
          }

          // Создаем security (не проверяем существование)
          await prisma.security.create({
            data: {
              holderId,
              emitentId,
              emissionId: emission.id,
              quantity: ordinaryQuantity,
              purchasedDate: null,
            },
          });

          stats.securities.created++;
        }

        // Привилегированные акции
        // R0222 - количество привилегированных акций
        const preferredQuantity = parseDbfNumber(record.R0222 || record.r0222) || 0;

        if (preferredQuantity > 0) {
          // Если у держателя есть привилегированные акции, ищем любую привилегированную эмиссию для этого эмитента
          const emission = await prisma.emission.findFirst({
            where: {
              emitentId,
              typeId: preferredType.id,
            },
            orderBy: { id: 'asc' }, // Берем первую (старейшую) эмиссию
          });

          if (!emission) {
            safeLog(`   ⚠️  Не найдена привилегированная эмиссия для эмитента ${emitentId}, пропускаем привилегированные акции держателя ${holderName}`);
            continue;
          }

          // Создаем security (не проверяем существование)
          await prisma.security.create({
            data: {
              holderId,
              emitentId,
              emissionId: emission.id,
              quantity: preferredQuantity,
              purchasedDate: null,
            },
          });

          stats.securities.created++;
        }
      } catch (error) {
        safeError('securities', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('securities', `Ошибка чтения RK02.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция блокировок из RK02.DBF
 * Обрабатывает заблокированные обычные и привилегированные акции
 */
async function migrateSecurityBlocks(folderName: string, folderPath: string, emitentId: number) {
  const rk02Path = path.join(folderPath, 'RK02.DBF');
  if (!fs.existsSync(rk02Path)) {
    return;
  }

  try {
    const records = await readDbfFile(rk02Path);

    // Получаем типы эмиссий один раз (выносим из цикла)
    const emissionTypes = await prisma.emissionType.findMany();
    const ordinaryType = emissionTypes.find(t => t.name.toLowerCase().includes('прост'));
    const preferredType = emissionTypes.find(t => t.name.toLowerCase().includes('привилег'));

    if (!ordinaryType || !preferredType) {
      safeError('blocks', 'Не найдены типы эмиссий (Простые или Привилегированные)');
      return;
    }

    for (const record of records) {
      try {
        const holderName = parseDbfString(record.R0202 || record.r0202);
        if (!holderName) continue;

        const holderKey = holderName.trim().toLowerCase();
        const holderId = holderNameMap.get(holderKey);

        if (!holderId) continue;

        // Заблокированные обычные акции
        // R0240 - количество заблокированных обычных акций
        const ordinaryBlocked = parseDbfNumber(record.R0240 || record.r0240) || 0;

        if (ordinaryBlocked > 0) {
          // Если есть заблокированные обычные акции, ищем любую обычную эмиссию
          const emission = await prisma.emission.findFirst({
            where: {
              emitentId,
              typeId: ordinaryType.id,
            },
            orderBy: { id: 'asc' },
          });

          if (!emission) {
            safeLog(`   ⚠️  Не найдена обычная эмиссия для блокировки (эмитент: ${emitentId}, держатель: ${holderName})`);
            continue;
          }

          const security = await prisma.security.findFirst({
            where: {
              holderId,
              emitentId,
              emissionId: emission.id,
            },
          });

          if (!security) {
            safeLog(`   ⚠️  Не найдена ценная бумага для блокировки обычных акций (номинал: ${ordinaryNominal}, эмитент: ${emitentId}, держатель: ${holderName})`);
            continue;
          }

          // Проверяем существование блока, чтобы не дублировать
          const existingBlock = await prisma.securityBlock.findUnique({
            where: { securityId: security.id },
          });

          if (!existingBlock) {
            await prisma.securityBlock.create({
              data: {
                securityId: security.id,
                quantity: ordinaryBlocked,
                blockDate: new Date(),
              },
            });

            stats.blocks.created++;
          } else {
            // Обновляем количество блокировки
            await prisma.securityBlock.update({
              where: { id: existingBlock.id },
              data: {
                quantity: ordinaryBlocked,
              },
            });

            stats.blocks.skipped++;
          }
        }

        // Заблокированные привилегированные акции
        // R0241 - количество заблокированных привилегированных акций
        const preferredBlocked = parseDbfNumber(record.R0241 || record.r0241) || 0;

        if (preferredBlocked > 0) {
          // Если есть заблокированные привилегированные акции, ищем любую привилегированную эмиссию
          const emission = await prisma.emission.findFirst({
            where: {
              emitentId,
              typeId: preferredType.id,
            },
            orderBy: { id: 'asc' },
          });

          if (!emission) {
            safeLog(`   ⚠️  Не найдена привилегированная эмиссия для блокировки (эмитент: ${emitentId}, держатель: ${holderName})`);
            continue;
          }

          const security = await prisma.security.findFirst({
            where: {
              holderId,
              emitentId,
              emissionId: emission.id,
            },
          });

          if (!security) {
            safeLog(`   ⚠️  Не найдена ценная бумага для блокировки привилегированных акций (номинал: ${preferredNominal}, эмитент: ${emitentId}, держатель: ${holderName})`);
            continue;
          }

          // Проверяем существование блока, чтобы не дублировать
          const existingBlock = await prisma.securityBlock.findUnique({
            where: { securityId: security.id },
          });

          if (!existingBlock) {
            await prisma.securityBlock.create({
              data: {
                securityId: security.id,
                quantity: preferredBlocked,
                blockDate: new Date(),
              },
            });

            stats.blocks.created++;
          } else {
            // Обновляем количество блокировки
            await prisma.securityBlock.update({
              where: { id: existingBlock.id },
              data: {
                quantity: preferredBlocked,
              },
            });

            stats.blocks.skipped++;
          }
        }
      } catch (error) {
        safeError('blocks', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('blocks', `Ошибка чтения RK02.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция залогов из RK02.DBF
 * Обрабатывает заложенные обычные и привилегированные акции
 */
async function migrateSecurityPledges(folderName: string, folderPath: string, emitentId: number) {
  const rk02Path = path.join(folderPath, 'RK02.DBF');
  if (!fs.existsSync(rk02Path)) {
    return;
  }

  try {
    const records = await readDbfFile(rk02Path);

    // Получаем типы эмиссий один раз (выносим из цикла)
    const emissionTypes = await prisma.emissionType.findMany();
    const ordinaryType = emissionTypes.find(t => t.name.toLowerCase().includes('прост'));
    const preferredType = emissionTypes.find(t => t.name.toLowerCase().includes('привилег'));

    if (!ordinaryType || !preferredType) {
      safeError('pledges', 'Не найдены типы эмиссий (Простые или Привилегированные)');
      return;
    }

    for (const record of records) {
      try {
        const holderName = parseDbfString(record.R0202 || record.r0202);
        if (!holderName) continue;

        const holderKey = holderName.trim().toLowerCase();
        const pledgerId = holderNameMap.get(holderKey);

        if (!pledgerId) continue;

        // Заложенные обычные акции
        // R0226 - количество заложенных обычных акций
        const ordinaryPledged = parseDbfNumber(record.R0226 || record.r0226) || 0;

        if (ordinaryPledged > 0) {
          // Если есть заложенные обычные акции, ищем любую обычную эмиссию
          const emission = await prisma.emission.findFirst({
            where: {
              emitentId,
              typeId: ordinaryType.id,
            },
            orderBy: { id: 'asc' },
          });

          if (!emission) {
            safeLog(`   ⚠️  Не найдена обычная эмиссия для залога (эмитент: ${emitentId}, держатель: ${holderName})`);
            continue;
          }

          const security = await prisma.security.findFirst({
            where: {
              holderId: pledgerId,
              emitentId,
              emissionId: emission.id,
            },
          });

          if (!security) {
            safeLog(`   ⚠️  Не найдена ценная бумага для залога обычных акций (номинал: ${ordinaryNominal}, эмитент: ${emitentId}, держатель: ${holderName})`);
            continue;
          }

          // Для залога нужен залогополучатель
          // Берем первого держателя как залогополучателя (в реальной базе это может быть по-другому)
          // Или можно создать специального держателя-залогополучателя
          const pledgee = await prisma.holder.findFirst({
            where: { id: { not: pledgerId } },
          });

          if (!pledgee) {
            safeLog(`   ⚠️  Не найден залогополучатель для залога обычных акций (держатель: ${holderName})`);
            continue;
          }

          // Проверяем существование залога для этой security
          const existingPledge = await prisma.securityPledge.findFirst({
            where: {
              securityId: security.id,
              pledgerId,
              pledgeeId: pledgee.id,
            },
          });

          if (!existingPledge) {
            await prisma.securityPledge.create({
              data: {
                securityId: security.id,
                pledgerId,
                pledgeeId: pledgee.id,
                pledgedQuantity: ordinaryPledged,
              },
            });

            stats.pledges.created++;
          } else {
            // Обновляем количество залога
            await prisma.securityPledge.update({
              where: { id: existingPledge.id },
              data: {
                pledgedQuantity: ordinaryPledged,
              },
            });

            stats.pledges.skipped++;
          }
        }

        // Заложенные привилегированные акции
        // R0227 - количество заложенных привилегированных акций
        const preferredPledged = parseDbfNumber(record.R0227 || record.r0227) || 0;

        if (preferredPledged > 0) {
          // Если есть заложенные привилегированные акции, ищем любую привилегированную эмиссию
          const emission = await prisma.emission.findFirst({
            where: {
              emitentId,
              typeId: preferredType.id,
            },
            orderBy: { id: 'asc' },
          });

          if (!emission) {
            safeLog(`   ⚠️  Не найдена привилегированная эмиссия для залога (эмитент: ${emitentId}, держатель: ${holderName})`);
            continue;
          }

          const security = await prisma.security.findFirst({
            where: {
              holderId: pledgerId,
              emitentId,
              emissionId: emission.id,
            },
          });

          if (!security) {
            safeLog(`   ⚠️  Не найдена ценная бумага для залога привилегированных акций (номинал: ${preferredNominal}, эмитент: ${emitentId}, держатель: ${holderName})`);
            continue;
          }

          const pledgee = await prisma.holder.findFirst({
            where: { id: { not: pledgerId } },
          });

          if (!pledgee) {
            safeLog(`   ⚠️  Не найден залогополучатель для залога привилегированных акций (держатель: ${holderName})`);
            continue;
          }

          // Проверяем существование залога для этой security
          const existingPledge = await prisma.securityPledge.findFirst({
            where: {
              securityId: security.id,
              pledgerId,
              pledgeeId: pledgee.id,
            },
          });

          if (!existingPledge) {
            await prisma.securityPledge.create({
              data: {
                securityId: security.id,
                pledgerId,
                pledgeeId: pledgee.id,
                pledgedQuantity: preferredPledged,
              },
            });

            stats.pledges.created++;
          } else {
            // Обновляем количество залога
            await prisma.securityPledge.update({
              where: { id: existingPledge.id },
              data: {
                pledgedQuantity: preferredPledged,
              },
            });

            stats.pledges.skipped++;
          }
        }
      } catch (error) {
        safeError('pledges', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('pledges', `Ошибка чтения RK02.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция транзакций из RK01.DBF
 */
async function migrateTransactions(folderName: string, folderPath: string, emitentId: number) {
  const rk01Path = path.join(folderPath, 'RK01.DBF');
  if (!fs.existsSync(rk01Path)) {
    safeLog(`   ⚠️  Файл RK01.DBF не найден в папке ${folderName}`);
    return;
  }

  try {
    const records = await readDbfFile(rk01Path);

    // Получаем операции транзакций
    const operations = await prisma.transactionOperation.findMany();
    if (operations.length === 0) {
      safeError('transactions', 'Не найдено операций транзакций. Сначала запустите migrate-reference-data.ts');
      return;
    }

    // Маппинг между числовыми кодами из RK13 и нашими кодами операций
    const rk13ToOurCodeMap = new Map<number, string>([
      [90, 'SALE'], // Куп-продажа
      [87, 'DONATION'], // Дарение
      [99, 'INHERITANCE'], // Наследство
      [89, 'TRANSFER'], // передача
      [24, 'EXCHANGE'], // Мена
      [122, 'TRUST_MANAGEMENT'], // довер.управл
      [106, 'GRATUITOUS_TRANSFER'], // безвозм.пере
      [10, 'LOCKING'], // блокирование
      [8, 'ARREST'], // арест
      [95, 'PLEDGE'], // Залог
      [97, 'UNPLEDGE'], // выс,из залог
      [1, 'PRIMARY_INPUT'], // перв.ввод
      [2, 'EMISSION'], // Эмиссия
      [125, 'EMISSION_PLACEMENT'], // размещ.эмисс
    ]);

    for (const record of records) {
      try {
        // Маппинг полей RK01 → Transaction
        // R0110 - код операции (N3) - числовой код из RK13
        const operationCodeNum = parseDbfNumber(record.R0110 || record.r0110);
        const contractDate = parseDbfDate(record.R0102 || record.r0102);
        const quantity = parseDbfNumber(record.R0113 || record.r0113) || 0;

        if (operationCodeNum === null || !contractDate) continue;

        // Сопоставляем числовой код из RK13 с нашим кодом операции
        const ourCode = rk13ToOurCodeMap.get(operationCodeNum);
        if (!ourCode) {
          continue; // Операция не сопоставлена, пропускаем
        }

        // Находим операцию по нашему коду
        const operation = operations.find(op => op.code === ourCode);
        if (!operation) {
          continue; // Операция не найдена
        }

        // Определяем эмиссию
        const isPreferred = parseDbfNumber(record.R0112 || record.r0112) === 1;
        // Для упрощения берем первую эмиссию нужного типа
        const emission = await prisma.emission.findFirst({
          where: {
            emitentId,
            type: {
              name: isPreferred ? { contains: 'Привилег' } : { contains: 'Прост' },
            },
          },
        });

        if (!emission) continue;

        // Определяем держателей (если есть)
        const holderFromName = parseDbfString(record.R0111 || record.r0111);
        const holderToName = parseDbfString(record.R0131 || record.r0131);

        let holderFromId = null;
        if (holderFromName) {
          const holderFrom = await prisma.holder.findFirst({
            where: { name: holderFromName.trim() },
          });
          holderFromId = holderFrom?.id || null;
        }

        let holderToId = null;
        if (holderToName) {
          const holderTo = await prisma.holder.findFirst({
            where: { name: holderToName.trim() },
          });
          holderToId = holderTo?.id || null;
        }

        // Создаем транзакцию (не проверяем существование)
        await prisma.transaction.create({
          data: {
            isExchange: false,
            quantity,
            contractDate,
            operationId: operation.id,
            emitentId,
            emissionId: emission.id,
            holderFromId,
            holderToId,
            createdAt: parseDbfDate(record.R0103 || record.r0103) || new Date(),
          },
        });

        stats.transactions.created++;
      } catch (error) {
        safeError('transactions', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('transactions', `Ошибка чтения RK01.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция входящих документов из RK04.DBF
 */
async function migrateIncomingDocuments(folderName: string, folderPath: string, emitentId: number) {
  const rk04Path = path.join(folderPath, 'RK04.DBF');
  if (!fs.existsSync(rk04Path)) {
    safeLog(`   ⚠️  Файл RK04.DBF не найден в папке ${folderName}`);
    return;
  }

  try {
    const records = await readDbfFile(rk04Path);

    for (const record of records) {
      try {
        const documentName = parseDbfString(record.R0403 || record.r0403);
        const receivedDate = parseDbfDate(record.R0404 || record.r0404);
        const fromHolderName = parseDbfString(record.R0405 || record.r0405);

        if (!documentName || !receivedDate) continue;

        const incomingNumber = `INC-${folderName}-${record.R0401 || record.r0401 || Date.now()}`;

        const existing = await prisma.incomingDocument.findFirst({
          where: { emitentId, incomingNumber },
        });

        if (existing) {
          stats.incomingDocuments.skipped++;
          continue;
        }

        let fromHolderId = null;
        if (fromHolderName) {
          const holder = await prisma.holder.findFirst({
            where: { name: fromHolderName.trim() },
          });
          fromHolderId = holder?.id || null;
        }

        await prisma.incomingDocument.create({
          data: {
            emitentId,
            incomingNumber,
            documentName,
            receivedDate,
            fromHolderId,
            status: 'PENDING',
          },
        });

        stats.incomingDocuments.created++;
      } catch (error) {
        safeError('incomingDocuments', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('incomingDocuments', `Ошибка чтения RK04.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция сертификатов из RK05.DBF
 */
async function migrateCertificates(folderName: string, folderPath: string, emitentId: number) {
  const rk05Path = path.join(folderPath, 'RK05.DBF');
  if (!fs.existsSync(rk05Path)) {
    safeLog(`   ⚠️  Файл RK05.DBF не найден в папке ${folderName}`);
    return;
  }

  try {
    const records = await readDbfFile(rk05Path);

    for (const record of records) {
      try {
        const certificateNumber = parseDbfString(record.R0502 || record.r0502);
        const issueDate = parseDbfDate(record.R0503 || record.r0503);
        const quantity = parseDbfNumber(record.R0504 || record.r0504) || 0;

        if (!certificateNumber || !issueDate) continue;

        // Проверяем существование по номеру сертификата
        const existing = await prisma.certificate.findUnique({
          where: { certificateNumber },
        });

        if (existing) {
          stats.certificates.skipped++;
          continue;
        }

        // Для упрощения берем первый security и holder
        const security = await prisma.security.findFirst({
          where: { emitentId },
        });

        if (!security) continue;

        // Создаем сертификат
        await prisma.certificate.create({
          data: {
            certificateNumber,
            securityId: security.id,
            holderId: security.holderId,
            quantity,
            issueDate,
            status: 'VALID',
          },
        });

        stats.certificates.created++;
      } catch (error) {
        safeError('certificates', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('certificates', `Ошибка чтения RK05.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция дивидендов из RK07.DBF
 */
async function migrateDividends(folderName: string, folderPath: string, emitentId: number) {
  const rk07Path = path.join(folderPath, 'RK07.DBF');
  if (!fs.existsSync(rk07Path)) {
    safeLog(`   ⚠️  Файл RK07.DBF не найден в папке ${folderName}`);
    return;
  }

  try {
    const records = await readDbfFile(rk07Path);

    for (const record of records) {
      try {
        const sharePrice = parseDbfNumber(record.R0705 || record.r0705);
        const percent = parseDbfNumber(record.R0706 || record.r0706);
        const dateCloseReestr = parseDbfDate(record.R0709 || record.r0709);

        if (sharePrice === null || !dateCloseReestr) continue;

        // Генерируем title
        const title = `Дивиденды ${folderName} ${dateCloseReestr.toISOString().split('T')[0]}`;

        // Создаем дивиденд (не проверяем существование)
        await prisma.dividend.create({
          data: {
            title,
            sharePrice,
            percent: percent !== null ? percent : undefined,
            amountShare: 0,
            amountShareCredited: 0,
            amountShareDebited: 0,
            amountPay: 0,
            monthYear: `${dateCloseReestr.getMonth() + 1}/${dateCloseReestr.getFullYear()}`,
            dateCloseReestr,
            emitentId,
          },
        });

        stats.dividends.created++;
      } catch (error) {
        safeError('dividends', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('dividends', `Ошибка чтения RK07.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Миграция операций с дивидендами из RK08.DBF
 */
async function migrateDividendTransactions(folderName: string, folderPath: string) {
  const rk08Path = path.join(folderPath, 'RK08.DBF');
  if (!fs.existsSync(rk08Path)) {
    safeLog(`   ⚠️  Файл RK08.DBF не найден в папке ${folderName}`);
    return;
  }

  try {
    const records = await readDbfFile(rk08Path);

    // Получаем все дивиденды для этого эмитента
    const emitentId = emitentFolderMap.get(folderName);
    if (!emitentId) return;

    const dividends = await prisma.dividend.findMany({
      where: { emitentId },
    });

    if (dividends.length === 0) {
      safeLog(`   ⚠️  Не найдено дивидендов для ${folderName}, пропускаем операции`);
      return;
    }

    const dividend = dividends[0]; // Берем первый дивиденд

    for (const record of records) {
      try {
        const holderName = parseDbfString(record.R0802 || record.r0802);
        const shareCount = parseDbfNumber(record.R0806 || record.r0806) || 0;
        const amountPay = parseDbfNumber(record.R0809 || record.r0809) || 0;

        if (!holderName) continue;

        const holder = await prisma.holder.findFirst({
          where: { name: holderName.trim() },
        });

        if (!holder) continue;

        // Создаем операцию с дивидендом
        await prisma.dividendTransaction.create({
          data: {
            dividendId: dividend.id,
            holderId: holder.id,
            shareCount,
            shareCredited: 0,
            shareDebited: 0,
            amountPay,
          },
        });

        stats.dividendTransactions.created++;
      } catch (error) {
        safeError('dividendTransactions', `Ошибка обработки записи: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } catch (error) {
    safeError('dividendTransactions', `Ошибка чтения RK08.DBF для ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Вывод статистики
 */
function printStats() {
  console.log('\n' + '='.repeat(60));
  console.log('📊 СТАТИСТИКА МИГРАЦИИ ДАННЫХ ЭМИТЕНТОВ');
  console.log('='.repeat(60));

  console.log(`\n🏢 Эмитенты:`);
  console.log(`   Создано: ${stats.emitents.created}, Пропущено: ${stats.emitents.skipped}, Ошибок: ${stats.emitents.errors}`);

  console.log(`\n📊 Эмиссии:`);
  console.log(`   Создано: ${stats.emissions.created}, Пропущено: ${stats.emissions.skipped}, Ошибок: ${stats.emissions.errors}`);

  console.log(`\n👥 Держатели:`);
  console.log(`   Создано: ${stats.holders.created}, Пропущено: ${stats.holders.skipped}, Ошибок: ${stats.holders.errors}`);

  console.log(`\n💼 Ценные бумаги:`);
  console.log(`   Создано: ${stats.securities.created}, Пропущено: ${stats.securities.skipped}, Ошибок: ${stats.securities.errors}`);

  console.log(`\n🔒 Блокировки:`);
  console.log(`   Создано: ${stats.blocks.created}, Пропущено: ${stats.blocks.skipped}, Ошибок: ${stats.blocks.errors}`);

  console.log(`\n🏛️  Залоги:`);
  console.log(`   Создано: ${stats.pledges.created}, Пропущено: ${stats.pledges.skipped}, Ошибок: ${stats.pledges.errors}`);

  console.log(`\n🔄 Транзакции:`);
  console.log(`   Создано: ${stats.transactions.created}, Пропущено: ${stats.transactions.skipped}, Ошибок: ${stats.transactions.errors}`);

  console.log(`\n📄 Входящие документы:`);
  console.log(`   Создано: ${stats.incomingDocuments.created}, Пропущено: ${stats.incomingDocuments.skipped}, Ошибок: ${stats.incomingDocuments.errors}`);

  console.log(`\n📜 Сертификаты:`);
  console.log(`   Создано: ${stats.certificates.created}, Пропущено: ${stats.certificates.skipped}, Ошибок: ${stats.certificates.errors}`);

  console.log(`\n💰 Дивиденды:`);
  console.log(`   Создано: ${stats.dividends.created}, Пропущено: ${stats.dividends.skipped}, Ошибок: ${stats.dividends.errors}`);

  console.log(`\n💵 Операции с дивидендами:`);
  console.log(`   Создано: ${stats.dividendTransactions.created}, Пропущено: ${stats.dividendTransactions.skipped}, Ошибок: ${stats.dividendTransactions.errors}`);

  console.log('\n' + '='.repeat(60));
}

/**
 * Главная функция
 */
async function main() {
  console.log('🚀 Начало миграции данных эмитентов из DBF в PostgreSQL...\n');

  try {
    // 1. Получаем список папок эмитентов
    if (!fs.existsSync(EMITENTS_PATH)) {
      console.error(`❌ Папка emitents не найдена: ${EMITENTS_PATH}`);
      process.exit(1);
    }

    const emitentFolders = fs.readdirSync(EMITENTS_PATH, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name);

    safeLog(`Найдено папок эмитентов: ${emitentFolders.length}\n`);

    // 2. Обрабатываем каждую папку эмитента
    for (const folderName of emitentFolders) {
      const folderPath = path.join(EMITENTS_PATH, folderName);
      safeLog(`\n📁 Обработка эмитента: ${folderName}`);

      try {
        // 2.1. Миграция эмитента
        const emitentId = await migrateEmitent(folderName, folderPath);
        if (!emitentId) {
          safeLog(`   ⚠️  Пропуск эмитента ${folderName} - не удалось создать`);
          continue;
        }

        // 2.2. Миграция эмиссий
        await migrateEmissions(folderName, folderPath, emitentId);

        // 2.3. Миграция держателей
        await migrateHolders(folderName, folderPath);

        // 2.4. Миграция ценных бумаг
        await migrateSecurities(folderName, folderPath, emitentId);

        // 2.5. Миграция блокировок
        await migrateSecurityBlocks(folderName, folderPath, emitentId);

        // 2.6. Миграция залогов
        await migrateSecurityPledges(folderName, folderPath, emitentId);

        // 2.7. Миграция транзакций
        await migrateTransactions(folderName, folderPath, emitentId);

        // 2.8. Миграция входящих документов
        await migrateIncomingDocuments(folderName, folderPath, emitentId);

        // 2.9. Миграция сертификатов
        await migrateCertificates(folderName, folderPath, emitentId);

        // 2.10. Миграция дивидендов
        await migrateDividends(folderName, folderPath, emitentId);

        // 2.11. Миграция операций с дивидендами
        await migrateDividendTransactions(folderName, folderPath);

        safeLog(`   ✅ Эмитент ${folderName} обработан`);
      } catch (error) {
        safeError('emitents', `Ошибка обработки эмитента ${folderName}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    // Статистика
    printStats();

    console.log('\n🎉 Миграция данных эмитентов завершена!');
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
