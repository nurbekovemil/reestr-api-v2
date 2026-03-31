import { z } from 'zod';

export const createUserSchema = z.object({
  body: z.object({
    login: z.string().min(3, 'Логин минимум 3 символа'),
    password: z.string().min(6, 'Пароль минимум 6 символов'),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID должен быть числом'),
  }),
  body: z.object({
    login: z.string().min(3).optional(),
    password: z.string().min(6).optional(),
    firstName: z.string().optional().nullable(),
    lastName: z.string().optional().nullable(),
  }),
});

export const getUserSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID должен быть числом'),
  }),
});

export type CreateUserInput = z.infer<typeof createUserSchema>['body'];
export type UpdateUserInput = z.infer<typeof updateUserSchema>['body'];
