---
name: Frontend React + Ant Design + Redux Toolkit
overview: Создание frontend приложения на React + TypeScript + Vite + Ant Design + Redux Toolkit для реестра акционеров с полным CRUD функционалом для всех модулей API
todos:
  - id: "1"
    content: Создать структуру проекта registrar-client-v2/ с базовой конфигурацией (package.json с Redux Toolkit, vite.config.ts, tsconfig.json)
    status: pending
  - id: "2"
    content: Настроить Redux store (index.ts, hooks.ts) с типизацией RootState и AppDispatch
    status: pending
  - id: "3"
    content: Создать authSlice с async thunks для авторизации (login, logout, checkAuth)
    status: pending
  - id: "4"
    content: Создать uiSlice для управления UI состоянием (модалки, меню, уведомления)
    status: pending
  - id: "5"
    content: Настроить базовый API клиент (axios) с JWT interceptors, использующий Redux store для токена
    status: pending
  - id: "6"
    content: Создать TypeScript типы для всех модулей API в src/types/index.ts
    status: pending
  - id: "7"
    content: Создать API сервисы для всех модулей (auth, emitents, emissions, holders, securities, transactions, dividends, reports)
    status: pending
  - id: "8"
    content: Создать Redux slices для всех модулей с async thunks (emitentsSlice, emissionsSlice, holdersSlice, securitiesSlice, transactionsSlice, dividendsSlice, reportsSlice)
    status: pending
  - id: "9"
    content: Реализовать страницу авторизации /login с формой Ant Design, интегрированную с Redux authSlice
    status: pending
  - id: "10"
    content: Создать PrivateRoute компонент для защиты роутов, проверяющий Redux auth state
    status: pending
  - id: "11"
    content: Создать основной Layout с навигацией (Header, Sidebar), интегрированный с Redux (auth logout, ui sidebar collapsed)
    status: pending
  - id: "12"
    content: Реализовать страницы CRUD для эмитентов (список с Redux state, форма создания/редактирования с Redux actions)
    status: pending
  - id: "13"
    content: Реализовать страницы CRUD для эмиссий с выбором типов из Redux state
    status: pending
  - id: "14"
    content: Реализовать страницы CRUD для держателей со справочниками из Redux state
    status: pending
  - id: "15"
    content: Реализовать страницы для ценных бумаг (список с фильтрами через Redux, детали с балансом из Redux)
    status: pending
  - id: "16"
    content: Реализовать страницы для транзакций (форма создания со справочниками из Redux, список через Redux)
    status: pending
  - id: "17"
    content: Реализовать страницы CRUD для дивидендов с Redux integration
    status: pending
  - id: "18"
    content: Реализовать страницу отчетов со всеми видами отчетов через Redux actions (fetchExtract, fetchOwners, fetchAccount, fetchQuarterly, fetchDashboard)
    status: pending
  - id: "19"
    content: Настроить роутинг React Router с Redux Provider в App.tsx
    status: pending
  - id: "20"
    content: Создать переиспользуемые компоненты (таблицы, формы, loading/error handling с Redux state)
    status: pending
---

# Frontend для Registrar API

## Структура проекта

```
registrar-client-v2/
├── src/
│   ├── components/          # Переиспользуемые компоненты
│   │   ├── Layout/          # Основной layout с навигацией
│   │   ├── Tables/          # Таблицы для списков
│   │   ├── Forms/           # Формы для создания/редактирования
│   │   └── common/          # Общие компоненты (Loading, Error)
│   ├── pages/               # Страницы приложения
│   │   ├── Auth/            # Страница авторизации
│   │   ├── Emitents/        # CRUD эмитентов
│   │   ├── Emissions/       # CRUD эмиссий
│   │   ├── Holders/         # CRUD держателей
│   │   ├── Securities/      # Список и детали ценных бумаг
│   │   ├── Transactions/    # Создание и список транзакций
│   │   ├── Dividends/       # CRUD дивидендов
│   │   └── Reports/         # Все отчеты
│   ├── store/               # Redux store
│   │   ├── index.ts         # Настройка store
│   │   ├── hooks.ts         # Типизированные хуки (useAppDispatch, useAppSelector)
│   │   └── slices/          # Redux slices
│   │       ├── authSlice.ts        # Авторизация (user, token)
│   │       ├── emitentsSlice.ts    # CRUD эмитентов
│   │       ├── emissionsSlice.ts   # CRUD эмиссий
│   │       ├── holdersSlice.ts     # CRUD держателей + справочники
│   │       ├── securitiesSlice.ts  # Ценные бумаги
│   │       ├── transactionsSlice.ts# Транзакции
│   │       ├── dividendsSlice.ts   # Дивиденды
│   │       ├── reportsSlice.ts     # Отчеты
│   │       └── uiSlice.ts          # UI состояние (модалки, уведомления)
│   ├── services/            # API клиент
│   │   ├── api.ts           # Базовый API клиент (axios)
│   │   └── modules/         # Сервисы для каждого модуля
│   ├── types/               # TypeScript типы
│   │   └── index.ts         # Общие типы для всех модулей
│   ├── utils/               # Утилиты
│   │   ├── auth.ts          # Работа с JWT токенами
│   │   └── format.ts        # Форматирование данных
│   ├── App.tsx              # Главный компонент с Provider
│   ├── main.tsx             # Точка входа
│   └── routes.tsx           # Конфигурация роутинга
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .env.example
└── README.md
```

## Основные технологии

- **React 18** - UI библиотека
- **TypeScript** - типизация
- **Vite** - сборщик и dev-сервер
- **Ant Design** - UI компоненты
- **React Router** - роутинг
- **Redux Toolkit** - управление состоянием
- **React Redux** - интеграция Redux с React
- **Axios** - HTTP клиент

## Управление состоянием с Redux Toolkit

### Store структура

Каждый slice содержит:

- **Initial state** - начальное состояние (items, current, loading, error)
- **Reducers** - синхронные действия
- **Async thunks** - асинхронные действия (API запросы)

### Redux Slices

1. **authSlice.ts** - авторизация

   - Состояние: `{ user: null, token: string | null, isAuthenticated: boolean, loading: boolean }`
   - Actions: `login`, `logout`, `checkAuth`
   - Async thunks: `loginUser`, `validateToken`

2. **emitentsSlice.ts** - эмитенты

   - Состояние: `{ items: [], current: null, loading: false, error: null }`
   - Async thunks: `fetchEmitents`, `fetchEmitentById`, `createEmitent`, `updateEmitent`, `deleteEmitent`

3. **emissionsSlice.ts** - эмиссии

   - Состояние: `{ items: [], types: [], current: null, loading: false }`
   - Async thunks: `fetchEmissions`, `fetchEmissionTypes`, `fetchEmissionById`, `createEmission`, `updateEmission`

4. **holdersSlice.ts** - держатели

   - Состояние: `{ items: [], types: [], statuses: [], districts: [], current: null, loading: false }`
   - Async thunks: `fetchHolders`, `fetchHolderTypes`, `fetchHolderStatuses`, `fetchDistricts`, `fetchHolderById`, `createHolder`, `updateHolder`, `deleteHolder`

5. **securitiesSlice.ts** - ценные бумаги

   - Состояние: `{ items: [], current: null, balance: null, loading: false }`
   - Async thunks: `fetchSecurities`, `fetchSecurityById`

6. **transactionsSlice.ts** - транзакции

   - Состояние: `{ items: [], operations: [], current: null, loading: false }`
   - Async thunks: `fetchTransactions`, `fetchOperations`, `fetchTransactionById`, `createTransaction`

7. **dividendsSlice.ts** - дивиденды

   - Состояние: `{ items: [], current: null, loading: false }`
   - Async thunks: `fetchDividends`, `fetchDividendById`, `createDividend`

8. **reportsSlice.ts** - отчеты

   - Состояние: `{ extract: null, owners: null, account: null, quarterly: null, dashboard: null, loading: false }`
   - Async thunks: `fetchExtract`, `fetchOwners`, `fetchAccount`, `fetchQuarterly`, `fetchDashboard`, `fetchBlocked`, `fetchPledged`

9. **uiSlice.ts** - UI состояние

   - Состояние: `{ sidebarCollapsed: boolean, modals: {}, notifications: [] }`
   - Actions: `toggleSidebar`, `openModal`, `closeModal`, `addNotification`, `removeNotification`

### Типизированные хуки

```typescript
// src/store/hooks.ts
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
```

## Страницы и функционал

### 1. Авторизация (`/login`)

- Форма входа (логин/пароль)
- Redux action для login
- Сохранение JWT токена в Redux и localStorage
- Редирект на главную после успешного входа
- Защита роутов через PrivateRoute компонент

### 2. Эмитенты (`/emitents`)

- Таблица со списком (данные из Redux)
- Модальное окно создания/редактирования (Redux actions)
- Удаление с подтверждением (Redux action)
- Фильтрация и поиск (локальное состояние)

### 3. Эмиссии (`/emissions`)

- Таблица со списком (Redux state)
- Фильтр по эмитенту (Redux action)
- Модальное окно создания с выбором типа эмиссии (Redux actions)
- Просмотр деталей эмиссии

### 4. Держатели (`/holders`)

- Таблица со списком (Redux state)
- Модальное окно создания/редактирования (Redux actions)
- Выбор типа, статуса, региона из справочников (Redux state)
- Удаление с подтверждением (Redux action)

### 5. Ценные бумаги (`/securities`)

- Таблица со списком (Redux state)
- Фильтры: держатель, эмитент, эмиссия (Redux actions)
- Просмотр деталей с балансом (Redux state: balance.total, blocked, pledged, available)

### 6. Транзакции (`/transactions`)

- Форма создания транзакции (Redux actions для операций, эмитентов)
  - Выбор типа операции (Redux state: operations)
  - Выбор эмитента и эмиссии (Redux state)
  - Выбор держателей (Redux state: holders)
  - Количество и дата
- Таблица со списком транзакций (Redux state)
- Фильтры: эмитент, держатель, даты (Redux actions)
- Просмотр деталей транзакции

### 7. Дивиденды (`/dividends`)

- Таблица со списком (Redux state)
- Модальное окно создания (Redux actions)
- Фильтры: эмитент, даты (Redux actions)
- Просмотр деталей с транзакциями

### 8. Отчеты (`/reports`)

- Выписка из реестра (Redux action: fetchExtract)
- Реестр собственников (Redux action: fetchOwners)
- Лицевой счет (Redux action: fetchAccount)
- Квартальный отчет (Redux action: fetchQuarterly)
- Дашборд статистика (Redux action: fetchDashboard)
- Заблокированные ЦБ (Redux action: fetchBlocked)
- Заложенные ЦБ (Redux action: fetchPledged)

## Файлы для создания

1. **Конфигурация проекта**

   - `package.json` - зависимости (React, Redux Toolkit, React Redux, Ant Design, React Router, Axios)
   - `vite.config.ts` - конфигурация Vite
   - `tsconfig.json` - TypeScript конфигурация
   - `.env.example` - пример env переменных (VITE_API_URL)

2. **Redux Store** (`src/store/`)

   - `index.ts` - настройка store (configureStore, RootState, AppDispatch)
   - `hooks.ts` - типизированные хуки (useAppDispatch, useAppSelector)
   - `slices/authSlice.ts` - авторизация с async thunks
   - `slices/emitentsSlice.ts` - CRUD эмитентов
   - `slices/emissionsSlice.ts` - CRUD эмиссий + типы
   - `slices/holdersSlice.ts` - CRUD держателей + справочники
   - `slices/securitiesSlice.ts` - ценные бумаги
   - `slices/transactionsSlice.ts` - транзакции + типы операций
   - `slices/dividendsSlice.ts` - CRUD дивидендов
   - `slices/reportsSlice.ts` - все отчеты
   - `slices/uiSlice.ts` - UI состояние (модалки, меню, уведомления)

3. **API клиент** (`src/services/`)

   - `api.ts` - базовый axios клиент с interceptors для JWT
   - `modules/auth.service.ts` - сервис авторизации
   - `modules/emitents.service.ts` - CRUD эмитентов
   - `modules/emissions.service.ts` - CRUD эмиссий
   - `modules/holders.service.ts` - CRUD держателей
   - `modules/securities.service.ts` - получение ценных бумаг
   - `modules/transactions.service.ts` - операции с транзакциями
   - `modules/dividends.service.ts` - CRUD дивидендов
   - `modules/reports.service.ts` - все отчеты

4. **Типы** (`src/types/`)

   - `index.ts` - общие типы для всех модулей (Emitent, Emission, Holder, Security, Transaction, Dividend, Report, User)

5. **Компоненты** (`src/components/`)

   - `Layout/MainLayout.tsx` - основной layout с Provider
   - `Layout/Header.tsx` - хедер с меню и кнопкой выхода (Redux logout)
   - `Layout/Sidebar.tsx` - боковое меню навигации (Redux uiSlice для collapsed)
   - `Forms/EmitentForm.tsx` - форма эмитента (Redux actions)
   - `Forms/EmissionForm.tsx` - форма эмиссии (Redux state для типов)
   - `Forms/HolderForm.tsx` - форма держателя (Redux state для справочников)
   - `Forms/TransactionForm.tsx` - форма транзакции (Redux state для операций, эмитентов, держателей)
   - `Forms/DividendForm.tsx` - форма дивиденда (Redux actions)
   - `Tables/DataTable.tsx` - переиспользуемая таблица
   - `common/Loading.tsx` - индикатор загрузки (Redux loading state)
   - `common/ErrorBoundary.tsx` - обработка ошибок
   - `common/PrivateRoute.tsx` - защита роутов (Redux auth state)

6. **Страницы** (`src/pages/`)

   - `Auth/LoginPage.tsx` - страница авторизации (Redux login action)
   - `Emitents/EmitentsList.tsx` - список эмитентов (Redux state + actions)
   - `Emitents/EmitentForm.tsx` - форма эмитента (Redux actions)
   - `Emissions/EmissionsList.tsx` - список эмиссий (Redux state)
   - `Emissions/EmissionForm.tsx` - форма эмиссии (Redux actions + state)
   - `Holders/HoldersList.tsx` - список держателей (Redux state)
   - `Holders/HolderForm.tsx` - форма держателя (Redux actions + state)
   - `Securities/SecuritiesList.tsx` - список ценных бумаг (Redux state + filters)
   - `Securities/SecurityDetails.tsx` - детали ценной бумаги (Redux state: balance)
   - `Transactions/TransactionsList.tsx` - список транзакций (Redux state)
   - `Transactions/TransactionForm.tsx` - форма транзакции (Redux state для справочников)
   - `Dividends/DividendsList.tsx` - список дивидендов (Redux state)
   - `Dividends/DividendForm.tsx` - форма дивиденда (Redux actions)
   - `Reports/ReportsPage.tsx` - страница отчетов (Redux actions для каждого отчета)

7. **Роутинг** (`src/`)

   - `routes.tsx` - конфигурация React Router с PrivateRoute
   - `App.tsx` - главный компонент с Redux Provider
   - `main.tsx` - точка входа

8. **Утилиты** (`src/utils/`)

   - `auth.ts` - работа с JWT (сохранение в localStorage, получение)
   - `format.ts` - форматирование дат, чисел, валют

## Особенности реализации с Redux Toolkit

1. **JWT авторизация**

   - Токен сохраняется в Redux store (authSlice) и localStorage
   - Axios interceptor добавляет токен из Redux в заголовки
   - Redux action `checkAuth` проверяет токен при загрузке приложения
   - PrivateRoute проверяет `isAuthenticated` из Redux state

2. **Загрузка данных**

   - Все API запросы через async thunks в Redux slices
   - Loading состояния в Redux (uiSlice или отдельные slices)
   - Кэширование данных в Redux state
   - Рефетч данных после мутаций (create/update/delete)

3. **Формы Ant Design**

   - Локальное состояние для формы (useState)
   - Redux actions для отправки данных (createAsyncThunk)
   - Отображение loading/error из Redux state
   - Обработка ошибок через rejected actions в Redux

4. **Таблицы**

   - Данные из Redux state через `useAppSelector`
   - Пагинация через Ant Design Table
   - Сортировка и фильтрация (локальное состояние или Redux)
   - Обновление данных через Redux actions

5. **Отчеты**

   - Формы для выбора параметров (локальное состояние)
   - Загрузка данных через Redux actions (createAsyncThunk)
   - Отображение результатов в таблицах (Redux state)

6. **UI состояние**

   - Модальные окна: открытие/закрытие через Redux uiSlice
   - Уведомления: Ant Design message/notification через Redux actions
   - Sidebar: collapsed состояние в Redux uiSlice

7. **Обработка ошибок**

   - Ошибки в rejected actions Redux slices
   - Отображение ошибок через Ant Design message (Redux middleware или компоненты)

## Интеграция с API

- **Base URL**: `http://localhost:5000/api` (настраивается через env: VITE_API_URL)
- **Авторизация**: JWT токен в заголовке `Authorization: Bearer <token>` (из Redux store)
- **Формат данных**: JSON для запросов и ответов
- **Обработка ошибок**: Унифицированная обработка через Redux rejected actions и Axios interceptors

## Скрипты для запуска

```bash
# Установка зависимостей
npm install

# Разработка
npm run dev

# Сборка для production
npm run build

# Превью production сборки
npm run preview
```

## Зависимости

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "@reduxjs/toolkit": "^2.0.0",
    "react-redux": "^9.0.0",
    "antd": "^5.12.0",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@types/react-redux": "^9.0.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "@vitejs/plugin-react": "^4.2.0"
  }
}
```

## Настройка окружения

`.env.example` должен содержать:

```
VITE_API_URL=http://localhost:5000/api
```