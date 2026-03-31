import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import {
  PrismaClientValidationError,
  PrismaClientKnownRequestError,
} from '@prisma/client/runtime/library';
import { AppError } from '../utils/errors';
import { config } from '../config';

const SERVER_ERROR_MESSAGE = 'Внутренняя ошибка сервера';

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  // Zod validation errors
  if (err instanceof ZodError) {
    return res.status(400).json({
      status: 'error',
      message: 'Ошибка валидации',
      errors: err.errors.map(e => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // Custom app errors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      ...(err.code && { code: err.code }),
    });
  }

  // Prisma: неверные аргументы/поля (валидация запроса к БД)
  if (err instanceof PrismaClientValidationError) {
    if (config.NODE_ENV === 'development') {
      console.error('PrismaClientValidationError:', err.message);
    }
    return res.status(400).json({
      status: 'error',
      message: 'Ошибка валидации данных запроса',
    });
  }

  // Prisma: известные ошибки БД (уникальность, не найдено, и т.д.)
  if (err instanceof PrismaClientKnownRequestError) {
    if (config.NODE_ENV === 'development') {
      console.error('PrismaClientKnownRequestError:', err.code, err.message);
    }
    const message =
      err.code === 'P2002'
        ? 'Запись с такими данными уже существует'
        : err.code === 'P2025'
          ? 'Запись не найдена'
          : 'Ошибка операции с данными';
    const status = err.code === 'P2002' ? 409 : 400;
    return res.status(status).json({
      status: 'error',
      message,
    });
  }

  // Любые остальные ошибки — короткий ответ, детали только в лог
  console.error('Unexpected error:', err);
  return res.status(500).json({
    status: 'error',
    message: SERVER_ERROR_MESSAGE,
  });
};