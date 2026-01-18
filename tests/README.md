# Тесты

Проект использует Vitest для тестирования.

## Структура тестов

```
tests/
├── unit/                    # Unit тесты
│   ├── utils/              # Тесты утилит
│   └── modules/            # Тесты модулей
│       └── transactions/   # Тесты стратегий
└── e2e/                    # E2E тесты
    ├── auth.spec.ts
    ├── emitents.spec.ts
    └── transactions.spec.ts
```

## Запуск тестов

```bash
# Все тесты
npm test

# Unit тесты
npm test tests/unit

# E2E тесты
npm run test:e2e

# Watch режим
npm run test:watch

# С покрытием кода
npm run test:coverage
```

## Unit тесты

Тестируют отдельные функции и классы:
- `utils/balance.spec.ts` - расчет баланса акций
- `utils/errors.spec.ts` - кастомные ошибки
- `modules/transactions/strategies/*.spec.ts` - стратегии транзакций

## E2E тесты

Тестируют полные сценарии через HTTP:
- `auth.spec.ts` - аутентификация
- `emitents.spec.ts` - CRUD эмитентов
- `transactions.spec.ts` - операции с транзакциями

**Важно:** E2E тесты требуют запущенную БД. Используйте тестовую БД!

## Тестовая БД

Для E2E тестов создайте отдельную тестовую БД:

```env
# .env.test
DATABASE_URL=postgresql://user:pass@localhost:5432/registrar_test_db
```

Перед запуском E2E тестов:
```bash
# Создать миграции для тестовой БД
DATABASE_URL=postgresql://.../registrar_test_db npx prisma migrate dev

# Заполнить справочники
DATABASE_URL=postgresql://.../registrar_test_db npm run db:seed
```