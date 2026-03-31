# Registrar API v2.0

API для реестра акционеров. Учет владельцев ценных бумаг, транзакции, отчеты.

## Технологии

- Node.js 20+
- Express 4.x
- TypeScript 5.x
- Prisma ORM
- PostgreSQL
- Zod (валидация)
- JWT (аутентификация)

## Быстрый старт

```bash
# 1. Установить зависимости
npm install

# 2. Настроить .env (скопировать из .env.example)
cp .env.example .env
# Отредактировать .env, указав DATABASE_URL

# 3. Запустить PostgreSQL через Docker
docker-compose up -d

# 4. Создать миграции и применить схему БД
npx prisma migrate dev --name init

# 5. Мигрировать справочники из старой базы DBF
npm run db:migrate-reference

# 6. Мигрировать данные эмитентов из старой базы DBF
npm run db:migrate-emitent

# 7. (Опционально) Заполнить тестовые данные
npm run db:seed

# 6. Запустить в dev режиме
npm run dev

# Сервер запустится на http://localhost:5000
```

## Установка без Docker

Если PostgreSQL уже установлен локально:

```bash
# 1. Установить зависимости
npm install

# 2. Настроить .env с вашей DATABASE_URL
cp .env.example .env
# Отредактировать .env

# 3. Создать миграции
npx prisma migrate dev --name init

# 4. Заполнить справочники
npm run db:seed

# 5. Запустить
npm run dev
```

## Production сборка

```bash
# Собрать TypeScript
npm run build

# Запустить production сервер
npm start
```

## Структура проекта

```
src/
├── config/          # Конфигурация
├── middleware/      # Express middleware
├── utils/           # Утилиты (balance, errors)
├── modules/         # Модули приложения
│   ├── auth/        # Аутентификация
│   ├── emitents/    # Эмитенты
│   ├── emissions/   # Эмиссии
│   ├── holders/     # Держатели
│   ├── securities/  # Ценные бумаги
│   ├── transactions/ # Транзакции
│   ├── dividends/   # Дивиденды
│   └── reports/     # Отчеты
└── app.ts           # Express app
```

## Тестовый пользователь

После выполнения `npm run db:seed` будет создан тестовый пользователь:
- **Логин**: `admin`
- **Пароль**: `admin123`

Пример запроса:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"admin","password":"admin123"}'
```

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
- `GET /api/emissions/types` - Типы эмиссий

### Holders
- `GET /api/holders` - Список
- `GET /api/holders/:id` - Детали
- `POST /api/holders` - Создать
- `PUT /api/holders/:id` - Обновить
- `DELETE /api/holders/:id` - Удалить

### Securities
- `GET /api/securities?holderId=&emitentId=` - Список
- `GET /api/securities/:id` - Детали с балансом

### Transactions
- `POST /api/transactions` - Создать операцию
- `GET /api/transactions?emitentId=` - Список
- `GET /api/transactions/:id` - Детали
- `GET /api/transactions/operations` - Типы операций

### Reports
- `GET /api/reports/extract/:emitentId` - Выписка из реестра
- `GET /api/reports/owners/:emitentId` - Реестр собственников
- `GET /api/reports/account/:emitentId/:holderId` - Лицевой счет
- `GET /api/reports/quarterly?year=&quarter=` - Квартальный отчет
- `GET /api/reports/dashboard` - Статистика

## Миграция данных из старой базы

Проект включает скрипты для миграции данных из старой базы DBF в PostgreSQL:

```bash
# 1. Мигрировать справочники (RK11, RK12, RK14, RK15)
npm run db:migrate-reference

# 2. Мигрировать данные эмитентов (RK01-RK08 для каждого эмитента)
npm run db:migrate-emitent
```

Подробная документация по миграции: [MIGRATION.md](./MIGRATION.md)

## Основные концепции

### Баланс акций

Каждая ценная бумага имеет баланс:
- `total` - Всего акций
- `blocked` - Заблокировано
- `pledged` - В залоге
- `available` - Доступно для операций

### Транзакции

Операции с акциями выполняются через стратегии:
- **TransferStrategy** - Передача (продажа, дарение, наследство...)
- **BlockingStrategy** - Блокировка/снятие
- **PledgeStrategy** - Залог/снятие залога
- **EmissionStrategy** - Первичное размещение

### Справочники

Справочники мигрируются из старой базы:
- **Категории акционеров** (RK11) - 21 категория
- **Подразделения** (RK12) - 109 подразделений
- **Типы эмиссий** (RK14) - простые именные, привилегированные
- **Статусы держателей** (RK15) - 5 статусов
- **Операции транзакций** - 18 операций (hardcoded с маппингом кодов из RK13)

## Документация API

После запуска сервера доступна интерактивная документация Swagger:

- **Swagger UI**: http://localhost:5001/api-docs

В документации можно:
- Просмотреть все доступные endpoints
- Увидеть схемы запросов и ответов
- Протестировать API прямо из браузера
- Авторизоваться через JWT токен

## Разработка

```bash
# Разработка с hot reload
npm run dev

# Тесты
npm test                    # Unit тесты
npm run test:watch          # Watch режим
npm run test:coverage       # С покрытием кода
npm run test:e2e            # E2E тесты

# Миграции
npm run db:migrate              # Prisma миграции схемы
npm run db:migrate-reference    # Миграция справочников из DBF
npm run db:migrate-emitent      # Миграция данных эмитентов из DBF

# Prisma Studio (GUI для БД)
npm run db:studio
```

## Тестирование

### Unit тесты

Тесты для утилит и стратегий:

```bash
npm test
```

**Покрытие:**
- `utils/balance.ts` - расчет баланса акций
- `utils/errors.ts` - кастомные ошибки
- `transactions/strategies/*` - все стратегии транзакций

### E2E тесты

Тесты для полных HTTP сценариев:

```bash
# Требуется запущенная тестовая БД
npm run test:e2e
```

**Покрытие:**
- Аутентификация (login)
- CRUD эмитентов
- Операции транзакций (первичный ввод, передача)

**Важно:** Для E2E тестов нужна отдельная тестовая БД. Создайте `.test.env` на основе `.test.env.example`.

## Лицензия

ISC