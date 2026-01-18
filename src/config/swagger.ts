import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './index';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Registrar API v2.0',
      version: '2.0.0',
      description: 'API для реестра акционеров. Учет владельцев ценных бумаг, транзакции, отчеты.',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.PORT}`,
        description: 'Development server',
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
    ],
  },
  apis: ['./src/modules/**/*.routes.ts', './src/modules/**/*.schema.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
