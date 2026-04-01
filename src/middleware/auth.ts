import { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UnauthorizedError } from '../utils/errors';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    login: string;
  };
}

export const authMiddleware: RequestHandler = (req, _res, next) => {
  try {
    const authReq = req as AuthRequest;
    const authHeader = authReq.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Токен не предоставлен');
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, config.JWT_SECRET) as { id: number; login: string };
    
    authReq.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new UnauthorizedError('Недействительный токен'));
    } else {
      next(error);
    }
  }
};