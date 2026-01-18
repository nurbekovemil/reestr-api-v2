import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    login: z.string().min(1, 'Логин обязателен'),
    password: z.string().min(1, 'Пароль обязателен'),
  }),
});

export type LoginInput = z.infer<typeof loginSchema>['body'];