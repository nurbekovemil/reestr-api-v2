import * as fs from 'fs';
import * as path from 'path';
import { DBFFile } from 'dbffile';
import * as iconv from 'iconv-lite';

/**
 * Утилиты для чтения DBF файлов с обработкой кодировки
 */

export interface DbfRecord {
  [key: string]: any;
}

/**
 * Читает DBF файл и возвращает массив записей
 * Пробует разные кодировки автоматически
 * @param filePath Путь к DBF файлу
 * @param encoding Кодировка исходного файла (по умолчанию пробует cp866, windows-1251, iso-8859-1)
 * @returns Массив записей
 */
export async function readDbfFile(
  filePath: string,
  encoding?: string
): Promise<DbfRecord[]> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Файл не найден: ${filePath}`);
  }

  // Список кодировок для попытки (win1251 в приоритете для кириллицы)
  const encodings = encoding 
    ? [encoding] 
    : ['win1251', 'windows-1251', 'cp866', 'iso-8859-1'];

  let lastError: Error | null = null;

  /**
   * Декодирует значение из бинарного формата
   */
  function decodeValue(value: any, encoding: string): any {
    if (typeof value === 'string') {
      try {
        const buffer = Buffer.from(value, 'binary');
        return iconv.decode(buffer, encoding);
      } catch (e) {
        // Если не получилось, возвращаем как есть
        return value;
      }
    }
    return value;
  }

  for (const enc of encodings) {
    try {
      // Читаем файл как бинарные данные
      const dbf = await DBFFile.open(filePath, {
        encoding: 'binary', // Читаем как бинарные данные
        readMode: 'loose',
        includeDeletedRecords: false,
      });

      const records: DbfRecord[] = [];

      // Используем async iterator для чтения записей
      for await (const record of dbf) {
        const decodedRecord: DbfRecord = {};

        // Обработать каждое поле
        for (const [key, value] of Object.entries(record)) {
          if (value instanceof Date) {
            decodedRecord[key] = value;
          } else if (typeof value === 'string') {
            // Декодируем строку из бинарного формата
            let decoded = decodeValue(value, enc);
            
            // Если результат все еще содержит нечитаемые символы, пробуем альтернативные кодировки
            if (/[^\x20-\x7Eа-яёА-ЯЁ0-9\s\-.,;:()]/.test(decoded)) {
              const altEncodings = ['win1251', 'windows-1251', 'cp866'];
              for (const altEnc of altEncodings) {
                if (altEnc === enc) continue; // Пропускаем уже испробованную
                try {
                  const testDecoded = decodeValue(value, altEnc);
                  // Проверяем, содержит ли результат читаемые символы
                  if (/[а-яёА-ЯЁa-zA-Z0-9]/.test(testDecoded) && 
                      !/[^\x20-\x7Eа-яёА-ЯЁ0-9\s\-.,;:()]/.test(testDecoded)) {
                    decoded = testDecoded;
                    break;
                  }
                } catch (e) {
                  continue;
                }
              }
            }
            
            // Очищаем от невидимых символов и лишних пробелов
            decoded = decoded.trim().replace(/\0/g, '').replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F-\x9F]/g, '');
            decodedRecord[key] = decoded;
          } else if (value !== null && value !== undefined) {
            decodedRecord[key] = value;
          } else {
            decodedRecord[key] = null;
          }
        }

        records.push(decodedRecord);
      }

      // Если успешно прочитали хотя бы одну запись, возвращаем результат
      if (records.length > 0) {
        return records;
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      // Пробуем следующую кодировку
      continue;
    }
  }

  // Если все кодировки не подошли, выбрасываем последнюю ошибку
  throw new Error(
    `Ошибка чтения DBF файла ${filePath} (попробованы кодировки: ${encodings.join(', ')}): ${lastError?.message || 'Неизвестная ошибка'}`
  );
}

/**
 * Преобразует дату из формата DBF (YYYYMMDD или число) в Date
 * @param value Значение из DBF
 * @returns Date или null
 */
export function parseDbfDate(value: any): Date | null {
  if (!value) return null;

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === 'number') {
    // Формат: YYYYMMDD как число (например, 20240119)
    const dateStr = String(value);
    if (dateStr.length === 8) {
      const year = parseInt(dateStr.substring(0, 4));
      const month = parseInt(dateStr.substring(4, 6)) - 1; // месяцы 0-11
      const day = parseInt(dateStr.substring(6, 8));
      return new Date(year, month, day);
    }
  }

  if (typeof value === 'string') {
    // Попытка распарсить строку
    const date = new Date(value);
    if (!isNaN(date.getTime())) {
      return date;
    }
  }

  return null;
}

/**
 * Преобразует число из DBF, обрабатывая пустые значения
 * @param value Значение из DBF
 * @returns Число или null
 */
export function parseDbfNumber(value: any): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const num = typeof value === 'number' ? value : parseFloat(String(value));
  return isNaN(num) ? null : num;
}

/**
 * Преобразует строку из DBF, удаляя лишние пробелы и невидимые символы
 * @param value Значение из DBF
 * @returns Строка или null
 */
export function parseDbfString(value: any): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  let str = String(value);
  // Удаляем нулевые байты и другие невидимые символы
  str = str.replace(/\0/g, '').replace(/[\x00-\x1F\x7F-\x9F]/g, '');
  str = str.trim();
  
  return str === '' ? null : str;
}

/**
 * Находит все DBF файлы в директории
 * @param dirPath Путь к директории
 * @returns Массив путей к DBF файлам
 */
export function findDbfFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) {
    return [];
  }

  const files: string[] = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isFile() && entry.name.toLowerCase().endsWith('.dbf')) {
      files.push(fullPath);
    } else if (entry.isDirectory()) {
      files.push(...findDbfFiles(fullPath));
    }
  }

  return files;
}

/**
 * Получает структуру полей DBF файла
 * @param filePath Путь к DBF файлу
 * @param encoding Кодировка исходного файла (по умолчанию CP866)
 * @returns Массив описаний полей
 */
export async function getDbfFields(
  filePath: string,
  encoding: string = 'cp866'
): Promise<Array<{ name: string; type: string; length: number; decimals: number }>> {
  try {
    const dbf = await DBFFile.open(filePath, {
      encoding,
      readMode: 'loose',
    });
    
    const fields = dbf.fields.map((field: any) => ({
      name: field.name,
      type: field.type,
      length: field.length,
      decimals: field.decimals,
    }));
    
    return fields;
  } catch (error) {
    throw new Error(`Ошибка чтения структуры DBF файла ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
