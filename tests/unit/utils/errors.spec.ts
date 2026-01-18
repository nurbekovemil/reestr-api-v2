import { describe, it, expect } from 'vitest';
import {
  AppError,
  BadRequestError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
} from '../../../src/utils/errors';

describe('Custom Errors', () => {
  it('should create AppError with default status code', () => {
    const error = new AppError('Test error');

    expect(error.message).toBe('Test error');
    expect(error.statusCode).toBe(500);
    expect(error).toBeInstanceOf(Error);
  });

  it('should create AppError with custom status code', () => {
    const error = new AppError('Test error', 404);

    expect(error.message).toBe('Test error');
    expect(error.statusCode).toBe(404);
  });

  it('should create BadRequestError with 400 status', () => {
    const error = new BadRequestError('Invalid input');

    expect(error.message).toBe('Invalid input');
    expect(error.statusCode).toBe(400);
    expect(error).toBeInstanceOf(AppError);
  });

  it('should create NotFoundError with default message', () => {
    const error = new NotFoundError();

    expect(error.message).toBe('Ресурс не найден');
    expect(error.statusCode).toBe(404);
  });

  it('should create NotFoundError with custom message', () => {
    const error = new NotFoundError('Эмитент не найден');

    expect(error.message).toBe('Эмитент не найден');
    expect(error.statusCode).toBe(404);
  });

  it('should create UnauthorizedError', () => {
    const error = new UnauthorizedError('Invalid token');

    expect(error.message).toBe('Invalid token');
    expect(error.statusCode).toBe(401);
  });

  it('should create ForbiddenError', () => {
    const error = new ForbiddenError('Access denied');

    expect(error.message).toBe('Access denied');
    expect(error.statusCode).toBe(403);
  });
});