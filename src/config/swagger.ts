import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './index';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Registrar API v2.0',
      version: '2.0.0',
      description: `API для реестра акционеров v2.0

Основные возможности:
- Управление эмитентами и эмиссиями
- Учет держателей ценных бумаг (включая номинальных держателей и управляющих)
- Операции с ценными бумагами (передача, блокировка, залог, погашение, конвертация, дробление/консолидация)
- Управление сертификатами ценных бумаг
- Входящие документы и их обработка
- Уведомления эмитентам
- Сводные приказы на депонирование от депозитариев
- Отчеты (выписки, реестры, регистрационный журнал)
- Начисление и выплата дивидендов`,
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.PORT}`,
        description: 'Development server (localhost)',
      },
      {
        url: `http://192.168.10.98:${config.PORT}`,
        description: 'Development server (network)',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              example: 'error',
            },
            message: {
              type: 'string',
              example: 'Ошибка валидации',
            },
          },
        },
        Success: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              example: 'success',
            },
            data: {
              type: 'object',
            },
          },
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Аутентификация' },
      { name: 'Emitents', description: 'Эмитенты' },
      { name: 'Emissions', description: 'Эмиссии' },
      { name: 'Holders', description: 'Держатели' },
      { name: 'Securities', description: 'Ценные бумаги' },
      { name: 'Transactions', description: 'Транзакции' },
      { name: 'Dividends', description: 'Дивиденды' },
      { name: 'Reports', description: 'Отчеты' },
      { name: 'Documents', description: 'Документы' },
      { name: 'Notifications', description: 'Уведомления' },
      { name: 'Certificates', description: 'Сертификаты' },
      { name: 'Deposits', description: 'Депозитарные операции' },
      { name: 'Journal', description: 'Журнал изменений' },
    ],
  },
  apis: ['./src/modules/**/*.routes.ts', './src/modules/**/*.schema.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
