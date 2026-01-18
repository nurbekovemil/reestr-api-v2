---
name: Registrar API Rewrite
overview: "Полное переписывание API реестра акционеров: Express + TypeScript + Prisma, чистая архитектура, Strategy pattern для транзакций."
todos:
  - id: phase1-init
    content: "Фаза 1: Инициализация проекта, Prisma schema, конфигурация, middleware"
    status: completed
  - id: phase2-crud
    content: "Фаза 2: CRUD модули - Emitents, Emissions, Holders, Securities"
    status: completed
  - id: phase3-transactions
    content: "Фаза 3: Транзакции со стратегиями (transfer, blocking, pledge, emission)"
    status: completed
  - id: phase4-reports
    content: "Фаза 4: Модуль отчетов - выписки, лицевой счет, квартальный отчет"
    status: completed
  - id: phase5-finalize
    content: "Фаза 5: Dividends, Docker, README, seed данные"
    status: completed
---

# План: API Реестра Акционеров

## ✅ ПРОЕКТ РЕАЛИЗОВАН

**Расположение проекта:** `/Users/emil/Documents/job/registrar-api-new/`

**Статус:** Все фазы завершены. Проект готов к запуску.

---

## Реализованные компоненты

### Инфраструктура ✅

- ✅ TypeScript 5.x (strict mode)
- ✅ Express 4.x приложение
- ✅ Prisma ORM с полной схемой БД
- ✅ Middleware (auth, validation, error handling)
- ✅ Конфигурация через env переменные
- ✅ Docker compose для PostgreSQL
- ✅ Dockerfile для production

### Созданные модули (8) ✅

1. **Auth** - Аутентификация через JWT

   - Login endpoint
   - JWT токены
   - Тестовый пользователь: admin/admin123

2. **Emitents** - CRUD эмитентов

   - Полный CRUD
   - Валидация через Zod
   - Проверка связанных данных при удалении

3. **Emissions** - CRUD эмиссий

   - CRUD операции
   - Управление остатком эмиссий
   - Типы эмиссий (справочник)

4. **Holders** - CRUD держателей + справочники

   - CRUD держателей
   - Справочники: типы, статусы, регионы
   - Полный CRUD для справочников

5. **Securities** - CRUD ценных бумаг

   - Просмотр ЦБ с балансом
   - Расчет доступного количества
   - Фильтрация по держателю/эмитенту/эмиссии

6. **Transactions** - Операции с акциями (Strategy Pattern)

   - **TransferStrategy** - передача акций (продажа, дарение, наследство, мена, передача в доверительное управление и т.д.)
   - **BlockingStrategy** - блокировка и снятие блокировки
   - **PledgeStrategy** - залог и снятие залога
   - **EmissionStrategy** - первичное размещение
   - Strategy Registry для автоматического выбора стратегии
   - Валидация доступного количества с учетом блокировок и залогов

7. **Reports** - Все отчеты в одном месте

   - Выписка из реестра (с балансом)
   - Реестр собственников (с паспортными данными)
   - Лицевой счет держателя
   - Квартальный отчет
   - Dashboard статистика
   - Заблокированные ЦБ
   - Заложенные ЦБ

8. **Dividends** - Дивиденды

   - Начисление дивидендов по фильтрам
   - Расчет сумм с учетом налога
   - Транзакции дивидендов для каждого держателя

### Утилиты ✅

- ✅ `calculateBalance()` - единый расчет баланса акций (total, blocked, pledged, available)
- ✅ Custom errors (BadRequestError, NotFoundError, UnauthorizedError, etc.)
- ✅ Async handler для routes
- ✅ Zod валидация всех входных данных

### Seed данные ✅

- ✅ Типы эмиссий (Простые, Привилегированные)
- ✅ Типы держателей (Физ. лицо, Юр. лицо)
- ✅ Статусы держателей (Активный, Неактивный)
- ✅ Регионы (Кыргызстан, Россия, Казахстан)
- ✅ 18 типов операций транзакций
- ✅ Тестовый пользователь (admin/admin123)

---

## Структура проекта

```
registrar-api-new/
├── prisma/
│   ├── schema.prisma       # Полная схема БД (все модели)
│   └── seed.ts             # Заполнение справочников
├── src/
│   ├── config/
│   │   ├── index.ts        # Env конфигурация
│   │   └── database.ts     # Prisma client
│   ├── middleware/
│   │   ├── auth.ts         # JWT аутентификация
│   │   ├── validate.ts     # Zod валидация
│   │   └── error-handler.ts # Обработка ошибок
│   ├── utils/
│   │   ├── balance.ts      # Расчет баланса акций
│   │   ├── errors.ts       # Custom errors
│   │   └── async-handler.ts # Async wrapper
│   ├── modules/
│   │   ├── auth/           # Аутентификация
│   │   ├── emitents/       # Эмитенты
│   │   ├── emissions/      # Эмиссии
│   │   ├── holders/        # Держатели + справочники
│   │   ├── securities/     # Ценные бумаги
│   │   ├── transactions/   # Транзакции
│   │   │   └── strategies/ # Strategy Pattern
│   │   │       ├── transfer.strategy.ts
│   │   │       ├── blocking.strategy.ts
│   │   │       ├── pledge.strategy.ts
│   │   │       ├── emission.strategy.ts
│   │   │       └── strategy.registry.ts
│   │   ├── dividends/      # Дивиденды
│   │   └── reports/        # Отчеты
│   ├── app.ts              # Express app
│   └── server.ts           # Entry point
├── tests/
├── package.json
├── tsconfig.json
├── docker-compose.yml
├── Dockerfile
└── README.md
```

---

## Статистика

- **TypeScript файлов:** 41
- **Модулей:** 8
- **Стратегий транзакций:** 6 (Transfer, Blocking, Unblocking, Pledge, Unpledge, Emission)
- **API endpoints:** ~35
- **Prisma моделей:** 18

---

## Запуск проекта

```bash
cd /Users/emil/Documents/job/registrar-api-new

# 1. Установить зависимости
npm install

# 2. Настроить .env
cp .env.example .env
# Отредактировать DATABASE_URL

# 3. Запустить PostgreSQL
docker-compose up -d

# 4. Создать миграции
npx prisma migrate dev --name init

# 5. Заполнить справочники
npm run db:seed

# 6. Запустить dev сервер
npm run dev
```

**Тестовый пользователь:**

- Логин: `admin`
- Пароль: `admin123`

---

## Ключевые архитектурные решения

### 1. Strategy Pattern для транзакций

Вместо большого switch/case все операции разделены на стратегии:

- **TransferStrategy** - все операции передачи (продажа, дарение, наследство, мена...)
- **BlockingStrategy/UnblockingStrategy** - блокировка/снятие
- **PledgeStrategy/UnpledgeStrategy** - залог/снятие залога
- **EmissionStrategy** - первичное размещение

Strategy Registry автоматически связывает операции из БД с соответствующими стратегиями.

### 2. Единый расчет баланса

Функция `calculateBalance()` используется везде:

- В транзакциях - для проверки доступного количества
- В отчетах - для вывода статуса акций
- Гарантирует консистентность данных

### 3. Все отчеты в одном модуле

Вместо разбросанных методов в разных сервисах, все отчеты собраны в модуле `reports/`:

- Выписка из реестра
- Реестр собственников
- Лицевой счет
- Квартальный отчет
- Dashboard
- Заблокированные/заложенные ЦБ

### 4. Zod валидация

Все входные данные валидируются через Zod:

- Type-safe
- Автоматические сообщения об ошибках
- Преобразование типов (string -> number)

---

## API Endpoints

### Auth

- `POST /api/auth/login` - Вход (не требует токена)

### Emitents

- `GET /api/emitents` - Список
- `GET /api/emitents/:id` - Детали
- `POST /api/emitents` - Создать
- `PUT /api/emitents/:id` - Обновить
- `DELETE /api/emitents/:id` - Удалить

### Emissions

- `GET /api/emissions?emitentId=` - Список
- `GET /api/emissions/:id` - Детали
- `POST /api/emissions` - Создать
- `PUT /api/emissions/:id` - Обновить
- `DELETE /api/emissions/:id` - Удалить
- `GET /api/emissions/types` - Типы эмиссий

### Holders

- `GET /api/holders` - Список
- `GET /api/holders/:id` - Детали
- `POST /api/holders` - Создать
- `PUT /api/holders/:id` - Обновить
- `DELETE /api/holders/:id` - Удалить
- `GET /api/holders/:id/securities` - ЦБ держателя
- `GET /api/holders/types` - Типы держателей (CRUD)
- `GET /api/holders/statuses` - Статусы (CRUD)
- `GET /api/holders/districts` - Регионы (CRUD)

### Securities

- `GET /api/securities?holderId=&emitentId=&emissionId=` - Список
- `GET /api/securities/:id` - Детали с балансом

### Transactions

- `POST /api/transactions` - Создать операцию
- `GET /api/transactions?emitentId=&holderId=&startDate=&endDate=` - Список
- `GET /api/transactions/:id` - Детали
- `GET /api/transactions/operations` - Типы операций

### Reports

- `GET /api/reports/extract/:emitentId` - Выписка из реестра
- `GET /api/reports/owners/:emitentId` - Реестр собственников
- `GET /api/reports/account/:emitentId/:holderId` - Лицевой счет
- `GET /api/reports/quarterly?year=&quarter=` - Квартальный отчет
- `GET /api/reports/dashboard` - Статистика
- `GET /api/reports/blocked/:emitentId` - Заблокированные ЦБ
- `GET /api/reports/pledged/:emitentId` - Заложенные ЦБ

### Dividends

- `POST /api/dividends` - Начислить дивиденды
- `GET /api/dividends?emitentId=&startDate=&endDate=` - Список
- `GET /api/dividends/:id` - Детали с транзакциями

---

## Что улучшено по сравнению со старым проектом

| Проблема старого проекта | Решение |

|---------------------------|---------|

| Закомментированный код везде | Удален, оставлена только рабочая версия |

| SQL Injection уязвимости | Prisma защищает от инъекций |

| Magic numbers (operation_id: 22) | Enum константы, операции в БД |

| Тип `any` повсюду | Строгая типизация через Zod и TypeScript |

| Дублирование кода | Единые утилиты (calculateBalance) |

| Огромные сервисы (800+ строк) | Модульная структура, сервисы по 100-200 строк |

| Отчеты разбросаны | Все в модуле `reports/` |

| Транзакции - один switch | Strategy Pattern, легко добавлять операции |

| Нет валидации | Zod валидация везде |

| Нет seed данных | Полный seed файл |

---

## Тесты ✅

Проект включает полный набор тестов:

### Unit тесты (6 файлов)

**Утилиты:**
- `tests/unit/utils/balance.spec.ts` - расчет баланса акций (6 тестов)
- `tests/unit/utils/errors.spec.ts` - кастомные ошибки (7 тестов)

**Стратегии транзакций:**
- `tests/unit/modules/transactions/strategies/transfer.strategy.spec.ts` - TransferStrategy
- `tests/unit/modules/transactions/strategies/blocking.strategy.spec.ts` - Blocking/Unblocking
- `tests/unit/modules/transactions/strategies/pledge.strategy.spec.ts` - Pledge/Unpledge
- `tests/unit/modules/transactions/strategies/emission.strategy.spec.ts` - EmissionStrategy

### E2E тесты (3 файла)

- `tests/e2e/auth.spec.ts` - аутентификация (4 теста)
- `tests/e2e/emitents.spec.ts` - CRUD эмитентов (7 тестов)
- `tests/e2e/transactions.spec.ts` - операции транзакций (4 теста)

**Всего:** 9 тестовых файлов, ~40+ тестов

### Запуск тестов

```bash
npm test              # Unit тесты
npm run test:watch    # Watch режим
npm run test:coverage # С покрытием
npm run test:e2e      # E2E тесты
```

Документация: `tests/README.md` и `TESTING.md`

---

## Следующие шаги (опционально)

- [ ] Добавить Swagger документацию (swagger-jsdoc уже в зависимостях)
- [ ] Добавить логирование запросов (pino-http настроен)
- [ ] Настроить CI/CD
- [ ] Добавить rate limiting
- [ ] Добавить pagination для списков
- [ ] Расширить покрытие тестами (добавить тесты для сервисов)

---

## Бизнес-логика

Система учета владельцев ценных бумаг (акций):

- **Эмитент** выпускает **эмиссии** (пакеты акций)
- **Держатели** владеют акциями из эмиссий
- Акции можно: передавать, блокировать, закладывать
- Все операции записываются в журнал транзакций
```mermaid
graph LR
    Emitent --> Emission
    Emission --> Security
    Security --> Holder
    Security --> Block[SecurityBlock]
    Security --> Pledge[SecurityPledge]
    Transaction --> Security
```


### Основные операции

1. **Передача акций** - списать у A, начислить B
2. **Блокировка** - уменьшить доступное количество
3. **Залог** - акции остаются у владельца, но ограничены
4. **Первичное размещение** - списать из эмиссии, создать Security

### Баланс акций

Каждая ценная бумага имеет баланс:

- `total` - Всего акций
- `blocked` - Заблокировано
- `pledged` - В залоге (отдано)
- `available` - Доступно для операций

При любой передаче проверяется: `quantity <= available = total - blocked - pledged`

---

## Технологии

- Node.js 20+
- Express 4.x
- TypeScript 5.x (strict)
- Prisma ORM
- PostgreSQL
- Zod (валидация)
- JWT (аутентификация)
- Docker (PostgreSQL)

---

## Файлы проекта

**Основные:**

- `package.json` - зависимости и скрипты
- `tsconfig.json` - TypeScript конфигурация
- `prisma/schema.prisma` - схема БД
- `prisma/seed.ts` - seed данные
- `docker-compose.yml` - PostgreSQL
- `Dockerfile` - production образ
- `.env.example` - пример конфигурации
- `README.md` - документация

**Код:**

- 41 TypeScript файл
- 8 модулей
- 6 стратегий транзакций
- Полная типизация
- Zod валидация везде

---

Проект полностью реализован и готов к использованию! 🎉