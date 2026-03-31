import bcrypt from 'bcryptjs';
import { prisma } from '../../config/database';
import { ConflictError, NotFoundError } from '../../utils/errors';
import { CreateUserInput, UpdateUserInput } from './users.schema';

const SALT_ROUNDS = 10;

const safeUser = (user: { id: number; login: string; firstName: string | null; lastName: string | null; createdAt: Date }) => ({
  id: user.id,
  login: user.login,
  firstName: user.firstName,
  lastName: user.lastName,
  createdAt: user.createdAt,
});

export const usersService = {
  async findAll() {
    const users = await prisma.user.findMany({
      select: { id: true, login: true, firstName: true, lastName: true, createdAt: true },
      orderBy: { id: 'asc' },
    });
    return users;
  },

  async findById(id: number) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, login: true, firstName: true, lastName: true, createdAt: true },
    });
    if (!user) throw new NotFoundError(`Пользователь #${id} не найден`);
    return user;
  },

  async create(data: CreateUserInput) {
    const existing = await prisma.user.findUnique({ where: { login: data.login } });
    if (existing) throw new ConflictError(`Логин "${data.login}" уже занят`);

    const hashed = await bcrypt.hash(data.password, SALT_ROUNDS);
    const user = await prisma.user.create({
      data: {
        login: data.login,
        password: hashed,
        firstName: data.firstName,
        lastName: data.lastName,
      },
    });
    return safeUser(user);
  },

  async update(id: number, data: UpdateUserInput) {
    await this.findById(id);

    if (data.login) {
      const existing = await prisma.user.findUnique({ where: { login: data.login } });
      if (existing && existing.id !== id) throw new ConflictError(`Логин "${data.login}" уже занят`);
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, SALT_ROUNDS);
    }

    const user = await prisma.user.update({ where: { id }, data: updateData });
    return safeUser(user);
  },

  async remove(id: number) {
    await this.findById(id);
    await prisma.user.delete({ where: { id } });
  },
};
