import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { config } from '../../config';
import { UnauthorizedError } from '../../utils/errors';
import { LoginInput } from './auth.schema';

export const authService = {
  async login(data: LoginInput) {
    // Найти пользователя
    const user = await prisma.user.findUnique({
      where: { login: data.login },
    });

    if (!user) {
      throw new UnauthorizedError('Неверный логин или пароль');
    }

    // Проверить пароль
    const passwordValid = await bcrypt.compare(data.password, user.password);

    if (!passwordValid) {
      throw new UnauthorizedError('Неверный логин или пароль');
    }

    // Создать токен
    const token = jwt.sign(
      { id: user.id, login: user.login },
      config.JWT_SECRET,
      { expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );

    return {
      user: {
        id: user.id,
        login: user.login,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      token,
    };
  },

  async validateToken(token: string) {
    try {
      const decoded = jwt.verify(token, config.JWT_SECRET) as {
        id: number;
        login: string;
      };
      return decoded;
    } catch (error) {
      throw new UnauthorizedError('Недействительный токен');
    }
  },
};