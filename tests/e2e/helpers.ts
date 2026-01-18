import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'path';
import request from 'supertest';

// Загрузить .test.env для e2e тестов ДО импорта приложения
// Это важно, чтобы config использовал тестовые переменные окружения
dotenvConfig({ path: resolve(__dirname, '../../.test.env') });

// Импортируем app после загрузки .test.env
import app from '../../src/app';

/**
 * Создать HTTP запрос к приложению
 */
export const createRequest = () => request(app);

/**
 * Получить токен авторизации для использования в тестах
 */
export async function getAuthToken(): Promise<string> {
  const response = await request(app)
    .post('/api/auth/login')
    .send({
      login: 'admin',
      password: 'admin123',
    });

  if (response.status !== 200 || !response.body.token) {
    throw new Error('Не удалось получить токен авторизации. Убедитесь, что тестовый пользователь существует.');
  }

  return response.body.token;
}

/**
 * Создать заголовок Authorization с токеном
 */
export function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}
