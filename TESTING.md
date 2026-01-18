# Руководство по тестированию

## Структура тестов

```
tests/
├── unit/                              # Unit тесты (6 файлов)
│   ├── utils/
│   │   ├── balance.spec.ts            # Расчет баланса
│   │   └── errors.spec.ts             # Кастомные ошибки
│   └── modules/transactions/strategies/
│       ├── transfer.strategy.spec.ts  # TransferStrategy
│       ├── blocking.strategy.spec.ts  # Blocking/Unblocking
│       ├── pledge.strategy.spec.ts    # Pledge/Unpledge
│       └── emission.strategy.spec.ts  # EmissionStrategy
│
└── e2e/                               # E2E тесты (3 файла)
    ├── auth.spec.ts                   # Аутентификация
    ├── emitents.spec.ts               # CRUD эмитентов
    └── transactions.spec.ts           # Операции транзакций
```

**Всего тестовых файлов:** 9

## Unit тесты

### Запуск

```bash
# Все unit тесты
npm test

# Конкретный файл
npm test balance.spec.ts

# Watch режим
npm run test:watch

# С покрытием
npm run test:coverage
```

### Что тестируется

**1. Утилиты (`utils/`)**
- `calculateBalance()` - все сценарии расчета баланса
- Custom errors - создание и свойства ошибок

**2. Стратегии транзакций (`transactions/strategies/`)**
- **TransferStrategy** - валидация и выполнение передачи
- **BlockingStrategy** - блокировка акций
- **UnblockingStrategy** - снятие блокировки
- **PledgeStrategy** - залог акций
- **UnpledgeStrategy** - снятие залога
- **EmissionStrategy** - первичное размещение

Каждая стратегия тестирует:
- Валидацию входных данных
- Успешное выполнение
- Обработку ошибок (недостаточно акций, не найдено и т.д.)

## E2E тесты

### Настройка

1. Создать тестовую БД:
```bash
createdb registrar_test_db
```

2. Настроить `.test.env`:
```bash
cp .test.env.example .test.env
# Отредактировать DATABASE_URL
```

3. Применить миграции:
```bash
DATABASE_URL=postgresql://.../registrar_test_db npx prisma migrate dev
```

4. Заполнить справочники:
```bash
DATABASE_URL=postgresql://.../registrar_test_db npm run db:seed
```

### Запуск

```bash
npm run test:e2e
```

### Что тестируется

**1. Auth (`auth.spec.ts`)**
- Успешный login
- Неверный пароль
- Несуществующий пользователь
- Валидация входных данных

**2. Emitents (`emitents.spec.ts`)**
- Создание эмитента
- Получение списка
- Получение по ID
- Обновление
- Удаление
- Защита от удаления с ЦБ

**3. Transactions (`transactions.spec.ts`)**
- Создание транзакции (первичный ввод)
- Создание транзакции (передача)
- Проверка недостаточного количества
- Получение списка транзакций
- Получение типов операций

## Примеры тестов

### Unit тест: Баланс

```typescript
it('should calculate balance correctly', () => {
  const balance = calculateBalance(1000, 200, 300);
  
  expect(balance.total).toBe(1000);
  expect(balance.blocked).toBe(200);
  expect(balance.pledged).toBe(300);
  expect(balance.available).toBe(500);
});
```

### Unit тест: Стратегия

```typescript
it('should transfer securities successfully', async () => {
  const mockTx = {
    security: {
      findUnique: vi.fn().mockResolvedValue({...}),
      update: vi.fn(),
      upsert: vi.fn(),
    },
  };
  
  await transferStrategy.execute(data, mockTx);
  
  expect(mockTx.security.update).toHaveBeenCalled();
});
```

### E2E тест

```typescript
it('POST /api/emitents - should create emitent', async () => {
  const response = await request(app)
    .post('/api/emitents')
    .set('Authorization', `Bearer ${token}`)
    .send({ fullName: 'Test' })
    .expect(201);
    
  expect(response.body).toHaveProperty('id');
});
```

## Coverage

Запуск с покрытием кода:

```bash
npm run test:coverage
```

Результаты будут в папке `coverage/`.

## CI/CD

Для CI/CD добавьте в workflow:

```yaml
- name: Run tests
  run: npm test
  
- name: Run E2E tests
  run: npm run test:e2e
  env:
    DATABASE_URL: postgresql://...
```
