# Документация API для фронтенда

## Базовая информация

**Base URL**: `http://localhost:5000/api` (или ваш production URL)

**Аутентификация**: Все endpoints, кроме `/api/auth/login`, требуют JWT токен в заголовке:
```
Authorization: Bearer <token>
```

**Content-Type**: `application/json`

---

## 🔐 Аутентификация

### POST `/api/auth/login`

Вход в систему. Возвращает JWT токен для дальнейшей авторизации.

**Запрос:**
```json
{
  "login": "admin",
  "password": "admin123"
}
```

**Ответ (200 OK):**
```json
{
  "user": {
    "id": 1,
    "login": "admin",
    "firstName": "Admin",
    "lastName": "User"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Ошибки:**
- `401 Unauthorized` - Неверные учетные данные

---

## 👥 Эмитенты (Emitents)

### GET `/api/emitents`

Получить список всех эмитентов.

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "fullName": "ООО \"Пример\"",
    "shortName": "Пример",
    "directorCompany": "Иванов И.И.",
    "legalAddress": "г. Москва, ул. Примерная, 1",
    "postalAddress": "г. Москва, ул. Примерная, 1",
    "phoneNumber": "+7 (999) 123-45-67",
    "email": "example@mail.ru",
    "bankName": "ПАО \"Банк\"",
    "bankAccount": "1234567890",
    "idNumber": "1234567890",
    "capital": 1000000,
    "contractDate": "2024-01-01T00:00:00.000Z",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET `/api/emitents/:id`

Получить эмитента по ID.

**Параметры:**
- `id` (path, number) - ID эмитента

**Ответ (200 OK):** Те же данные, что и в списке (один объект)

**Ошибки:**
- `404 Not Found` - Эмитент не найден

### POST `/api/emitents`

Создать нового эмитента.

**Запрос:**
```json
{
  "fullName": "ООО \"Новый эмитент\"",
  "shortName": "Новый",
  "directorCompany": "Петров П.П.",
  "legalAddress": "г. Москва, ул. Новая, 2",
  "postalAddress": "г. Москва, ул. Новая, 2",
  "phoneNumber": "+7 (999) 111-22-33",
  "email": "new@mail.ru",
  "bankName": "ПАО \"Банк\"",
  "bankAccount": "0987654321",
  "idNumber": "0987654321",
  "capital": 500000,
  "contractDate": "2024-01-15T00:00:00.000Z"
}
```

**Поля:**
- `fullName` (string, **обязательно**) - Полное наименование
- `shortName` (string, опционально) - Сокращенное наименование
- `directorCompany` (string, опционально) - Директор компании
- `legalAddress` (string, опционально) - Юридический адрес
- `postalAddress` (string, опционально) - Почтовый адрес
- `phoneNumber` (string, опционально) - Телефон
- `email` (string, опционально) - Email (валидный формат)
- `bankName` (string, опционально) - Название банка
- `bankAccount` (string, опционально) - Банковский счет
- `idNumber` (string, опционально) - Идентификационный номер
- `capital` (number, опционально) - Капитал
- `contractDate` (string, опционально) - Дата договора (ISO 8601)

**Ответ (201 Created):** Созданный объект эмитента

### PUT `/api/emitents/:id`

Обновить данные эмитента.

**Параметры:**
- `id` (path, number) - ID эмитента

**Запрос:** Все поля опциональны (частичное обновление)

**Ответ (200 OK):** Обновленный объект эмитента

**Ошибки:**
- `404 Not Found` - Эмитент не найден

### DELETE `/api/emitents/:id`

Удалить эмитента.

**Параметры:**
- `id` (path, number) - ID эмитента

**Ответ (204 No Content):** Пустое тело

**Ошибки:**
- `400 Bad Request` - Невозможно удалить (есть связанные данные)
- `404 Not Found` - Эмитент не найден

---

## 📄 Эмиссии (Emissions)

### GET `/api/emissions`

Получить список эмиссий с опциональной фильтрацией по эмитенту.

**Query параметры:**
- `emitentId` (number, опционально) - Фильтр по эмитенту

**Пример:** `GET /api/emissions?emitentId=1`

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "regNumber": "REG-001",
    "releaseDate": "2024-01-01T00:00:00.000Z",
    "nominal": 1000,
    "startCount": 10000,
    "count": 8500,
    "typeId": 1,
    "emitentId": 1,
    "type": {
      "id": 1,
      "name": "Обыкновенные акции"
    },
    "emitent": {
      "id": 1,
      "fullName": "ООО \"Пример\"",
      "shortName": "Пример"
    }
  }
]
```

**Примечание:** 
- `startCount` - начальное количество акций в эмиссии
- `count` - остаток нераспределенных акций (уменьшается при первичном размещении)

### Процесс эмиссии и первичного размещения

Эмиссия проходит в два этапа:

1. **Создание эмиссии** (`POST /api/emissions`)
   - Регистрируется новая эмиссия с указанием общего количества акций (`startCount`)
   - Автоматически устанавливается `count = startCount` (все акции нераспределены)

2. **Первичное размещение** (`POST /api/transactions` с операцией эмиссии)
   - Создается транзакция с типом операции `PRIMARY_INPUT`, `EMISSION` или `EMISSION_PLACEMENT`
   - Указывается `holderToId` (держатель, которому размещаются акции)
   - Система автоматически:
     - Проверяет достаточность нераспределенных акций (`count >= quantity`)
     - Уменьшает остаток эмиссии (`count -= quantity`)
     - Создает или обновляет ценную бумагу у держателя-получателя

**Пример полного процесса:**

```bash
# 1. Создать эмиссию (10000 акций)
POST /api/emissions
{
  "regNumber": "REG-001",
  "nominal": 1000,
  "startCount": 10000,
  "typeId": 1,
  "emitentId": 1
}
# Результат: emission.count = 10000 (все нераспределены)

# 2. Разместить 3000 акций держателю с ID=5
POST /api/transactions
{
  "operationId": 1,  // ID операции "PRIMARY_INPUT"
  "emitentId": 1,
  "emissionId": 1,
  "holderToId": 5,
  "quantity": 3000,
  "contractDate": "2024-01-15T00:00:00.000Z"
}
# Результат: 
# - emission.count = 7000 (осталось нераспределенных)
# - У держателя ID=5 создана Security с quantity=3000

# 3. Разместить еще 2000 акций тому же держателю
POST /api/transactions
{
  "operationId": 1,
  "emitentId": 1,
  "emissionId": 1,
  "holderToId": 5,
  "quantity": 2000,
  "contractDate": "2024-01-20T00:00:00.000Z"
}
# Результат:
# - emission.count = 5000
# - У держателя ID=5 Security обновлена: quantity=5000 (3000+2000)
```

### GET `/api/emissions/types`

Получить список типов эмиссий (справочник).

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Обыкновенные акции"
  },
  {
    "id": 2,
    "name": "Привилегированные акции"
  }
]
```

### GET `/api/emissions/:id`

Получить эмиссию по ID.

**Параметры:**
- `id` (path, number) - ID эмиссии

**Ответ (200 OK):** Данные эмиссии (как в списке)

### POST `/api/emissions`

Создать новую эмиссию.

**Запрос:**
```json
{
  "regNumber": "REG-002",
  "releaseDate": "2024-01-15T00:00:00.000Z",
  "nominal": 1000,
  "startCount": 5000,
  "typeId": 1,
  "emitentId": 1
}
```

**Поля:**
- `regNumber` (string, **обязательно**) - Регистрационный номер
- `releaseDate` (string, опционально) - Дата выпуска (ISO 8601)
- `nominal` (number, **обязательно**, > 0) - Номинал
- `startCount` (integer, **обязательно**, > 0) - Начальное количество
- `typeId` (integer, **обязательно**, > 0) - ID типа эмиссии
- `emitentId` (integer, **обязательно**, > 0) - ID эмитента

**Ответ (201 Created):** Созданная эмиссия

### PUT `/api/emissions/:id`

Обновить эмиссию.

**Параметры:**
- `id` (path, number) - ID эмиссии

**Запрос:** Частичное обновление

**Ответ (200 OK):** Обновленная эмиссия

### DELETE `/api/emissions/:id`

Удалить эмиссию.

**Параметры:**
- `id` (path, number) - ID эмиссии

**Ответ (204 No Content)**

---

## 👤 Держатели (Holders)

### GET `/api/holders`

Получить список всех держателей.

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Иванов Иван Иванович",
    "actualAddress": "г. Москва, ул. Примерная, 10",
    "legalAddress": "г. Москва, ул. Примерная, 10",
    "phoneNumber": "+7 (999) 123-45-67",
    "email": "ivanov@mail.ru",
    "passportType": "Паспорт",
    "passportNumber": "1234 567890",
    "passportAgency": "УФМС г. Москвы",
    "inn": "123456789012",
    "typeId": 1,
    "statusId": 1,
    "districtId": 1,
    "type": {
      "id": 1,
      "name": "Физическое лицо"
    },
    "status": {
      "id": 1,
      "name": "Активный"
    },
    "district": {
      "id": 1,
      "name": "Москва"
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET `/api/holders/:id`

Получить держателя по ID.

**Параметры:**
- `id` (path, number) - ID держателя

**Ответ (200 OK):** Данные держателя

### GET `/api/holders/:id/securities`

Получить ценные бумаги держателя.

**Параметры:**
- `id` (path, number) - ID держателя

**Query параметры:**
- `startDate` (string, опционально) - Начальная дата (ISO 8601)
- `endDate` (string, опционально) - Конечная дата (ISO 8601)

**Пример:** `GET /api/holders/1/securities?startDate=2024-01-01T00:00:00.000Z&endDate=2024-12-31T23:59:59.999Z`

**Ответ (200 OK):** Список ценных бумаг держателя

### POST `/api/holders`

Создать нового держателя.

**Запрос:**
```json
{
  "name": "Петров Петр Петрович",
  "actualAddress": "г. Санкт-Петербург, ул. Новая, 20",
  "legalAddress": "г. Санкт-Петербург, ул. Новая, 20",
  "phoneNumber": "+7 (999) 111-22-33",
  "email": "petrov@mail.ru",
  "passportType": "Паспорт",
  "passportNumber": "9876 543210",
  "passportAgency": "УФМС г. СПб",
  "inn": "987654321098",
  "typeId": 1,
  "statusId": 1,
  "districtId": 2
}
```

**Поля:**
- `name` (string, **обязательно**) - Имя
- `actualAddress` (string, опционально) - Фактический адрес
- `legalAddress` (string, опционально) - Юридический адрес
- `phoneNumber` (string, опционально) - Телефон
- `email` (string, опционально) - Email
- `passportType` (string, опционально) - Тип паспорта
- `passportNumber` (string, опционально) - Номер паспорта
- `passportAgency` (string, опционально) - Орган выдачи
- `inn` (string, опционально) - ИНН
- `typeId` (integer, **обязательно**, > 0) - ID типа держателя
- `statusId` (integer, опционально, > 0) - ID статуса
- `districtId` (integer, опционально, > 0) - ID региона

**Ответ (201 Created):** Созданный держатель

### PUT `/api/holders/:id`

Обновить держателя.

**Параметры:**
- `id` (path, number) - ID держателя

**Запрос:** Частичное обновление

**Ответ (200 OK):** Обновленный держатель

### DELETE `/api/holders/:id`

Удалить держателя.

**Параметры:**
- `id` (path, number) - ID держателя

**Ответ (204 No Content)**

---

### Справочники держателей

#### GET `/api/holders/types`

Получить типы держателей.

**Ответ (200 OK):**
```json
[
  { "id": 1, "name": "Физическое лицо" },
  { "id": 2, "name": "Юридическое лицо" }
]
```

#### POST `/api/holders/types`

Создать тип держателя.

**Запрос:**
```json
{
  "name": "ИП"
}
```

**Ответ (201 Created):** Созданный тип

#### PUT `/api/holders/types/:id`

Обновить тип держателя.

**Параметры:**
- `id` (path, number) - ID типа

**Запрос:**
```json
{
  "name": "Обновленное название"
}
```

**Ответ (200 OK):** Обновленный тип

#### DELETE `/api/holders/types/:id`

Удалить тип держателя.

**Параметры:**
- `id` (path, number) - ID типа

**Ответ (204 No Content)**

---

#### GET `/api/holders/statuses`

Получить статусы держателей.

**Ответ (200 OK):**
```json
[
  { "id": 1, "name": "Активный" },
  { "id": 2, "name": "Неактивный" }
]
```

#### POST `/api/holders/statuses`

Создать статус держателя.

**Запрос:**
```json
{
  "name": "Заблокирован"
}
```

#### PUT `/api/holders/statuses/:id`

Обновить статус держателя.

#### DELETE `/api/holders/statuses/:id`

Удалить статус держателя.

---

#### GET `/api/holders/districts`

Получить регионы (районы).

**Ответ (200 OK):**
```json
[
  { "id": 1, "name": "Москва" },
  { "id": 2, "name": "Санкт-Петербург" }
]
```

#### POST `/api/holders/districts`

Создать регион.

**Запрос:**
```json
{
  "name": "Новосибирск"
}
```

#### PUT `/api/holders/districts/:id`

Обновить регион.

#### DELETE `/api/holders/districts/:id`

Удалить регион.

---

## 💼 Ценные бумаги (Securities)

### GET `/api/securities`

Получить список ценных бумаг с фильтрацией.

**Query параметры:**
- `holderId` (number, опционально) - Фильтр по держателю
- `emitentId` (number, опционально) - Фильтр по эмитенту
- `emissionId` (number, опционально) - Фильтр по эмиссии

**Примеры:**
- `GET /api/securities?holderId=1`
- `GET /api/securities?emitentId=1`
- `GET /api/securities?holderId=1&emitentId=1`

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "quantity": 1000,
    "holderId": 1,
    "emissionId": 1,
    "holder": {
      "id": 1,
      "name": "Иванов Иван Иванович"
    },
    "emission": {
      "id": 1,
      "regNumber": "REG-001",
      "nominal": 1000
    }
  }
]
```

### GET `/api/securities/:id`

Получить ценную бумагу по ID с расчетом баланса.

**Параметры:**
- `id` (path, number) - ID ценной бумаги

**Ответ (200 OK):**
```json
{
  "id": 1,
  "quantity": 1000,
  "holderId": 1,
  "emissionId": 1,
  "balance": {
    "total": 1000,
    "blocked": 100,
    "pledged": 50,
    "available": 850
  },
  "holder": {
    "id": 1,
    "name": "Иванов Иван Иванович"
  },
  "emission": {
    "id": 1,
    "regNumber": "REG-001",
    "nominal": 1000,
    "emitent": {
      "id": 1,
      "fullName": "ООО \"Пример\""
    }
  }
}
```

**Баланс:**
- `total` - Всего акций
- `blocked` - Заблокировано
- `pledged` - В залоге
- `available` - Доступно для операций (total - blocked - pledged)

---

## 🔄 Транзакции (Transactions)

### GET `/api/transactions/operations`

Получить список типов операций (справочник).

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "code": "EMISSION",
    "name": "Первичное размещение",
    "group": "emission"
  },
  {
    "id": 2,
    "code": "TRANSFER",
    "name": "Передача",
    "group": "transfer"
  },
  {
    "id": 3,
    "code": "BLOCK",
    "name": "Блокировка",
    "group": "blocking"
  },
  {
    "id": 4,
    "code": "UNBLOCK",
    "name": "Снятие блокировки",
    "group": "blocking"
  },
  {
    "id": 5,
    "code": "PLEDGE",
    "name": "Залог",
    "group": "pledge"
  },
  {
    "id": 6,
    "code": "UNPLEDGE",
    "name": "Снятие залога",
    "group": "pledge"
  }
]
```

### GET `/api/transactions`

Получить список транзакций с фильтрацией.

**Query параметры:**
- `emitentId` (number, опционально) - Фильтр по эмитенту
- `emissionId` (number, опционально) - Фильтр по эмиссии
- `holderId` (number, опционально) - Фильтр по держателю (участник транзакции)
- `startDate` (string, опционально) - Начальная дата (ISO 8601)
- `endDate` (string, опционально) - Конечная дата (ISO 8601)

**Примеры:**
- `GET /api/transactions?emitentId=1`
- `GET /api/transactions?holderId=1&startDate=2024-01-01T00:00:00.000Z&endDate=2024-12-31T23:59:59.999Z`

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "operationId": 1,
    "emitentId": 1,
    "emissionId": 1,
    "holderFromId": null,
    "holderToId": 1,
    "quantity": 1000,
    "amount": 1000000,
    "contractDate": "2024-01-01T00:00:00.000Z",
    "isExchange": false,
    "operation": {
      "id": 1,
      "code": "EMISSION",
      "name": "Первичное размещение"
    },
    "emitent": {
      "id": 1,
      "fullName": "ООО \"Пример\""
    },
    "emission": {
      "id": 1,
      "regNumber": "REG-001"
    },
    "holderFrom": null,
    "holderTo": {
      "id": 1,
      "name": "Иванов Иван Иванович"
    },
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET `/api/transactions/:id`

Получить транзакцию по ID.

**Параметры:**
- `id` (path, number) - ID транзакции

**Ответ (200 OK):** Полные данные транзакции

### POST `/api/transactions`

Создать транзакцию (выполнить операцию с ценными бумагами).

**Запрос (Первичное размещение):**
```json
{
  "operationId": 1,
  "emitentId": 1,
  "emissionId": 1,
  "holderFromId": null,
  "holderToId": 1,
  "quantity": 1000,
  "amount": 1000000,
  "contractDate": "2024-01-15T00:00:00.000Z",
  "isExchange": false
}
```

**Запрос (Передача акций):**
```json
{
  "operationId": 2,
  "emitentId": 1,
  "emissionId": 1,
  "holderFromId": 1,
  "holderToId": 2,
  "quantity": 100,
  "amount": 100000,
  "contractDate": "2024-01-15T00:00:00.000Z",
  "isExchange": false
}
```

**Запрос (Блокировка):**
```json
{
  "operationId": 3,
  "emitentId": 1,
  "emissionId": 1,
  "holderFromId": null,
  "holderToId": 1,
  "quantity": 50,
  "contractDate": "2024-01-15T00:00:00.000Z"
}
```

**Поля:**
- `operationId` (integer, **обязательно**, > 0) - ID типа операции
- `emitentId` (integer, **обязательно**, > 0) - ID эмитента
- `emissionId` (integer, **обязательно**, > 0) - ID эмиссии
- `holderFromId` (integer, опционально, nullable) - ID держателя-отправителя
- `holderToId` (integer, опционально, nullable) - ID держателя-получателя
- `quantity` (integer, **обязательно**, > 0) - Количество акций
- `amount` (number, опционально, nullable, >= 0) - Сумма сделки
- `contractDate` (string, **обязательно**) - Дата договора (ISO 8601)
- `isExchange` (boolean, опционально, default: false) - Является ли биржевой сделкой

**Важно:**
- Для операций передачи: обязательны `holderFromId` и `holderToId`
- Для эмиссии (первичного размещения): обязателен только `holderToId`, `holderFromId` должен быть `null`
- Для блокировки/снятия блокировки: обязателен `holderToId` (держатель, у которого блокируются акции), `holderFromId` должен быть `null`
- Для залога: обязательны `holderFromId` (залогодатель) и `holderToId` (залогодержатель)
- Система автоматически проверяет достаточность доступных акций для операций передачи и блокировки
- При эмиссии система проверяет остаток нераспределенных акций (`emission.count`) и автоматически уменьшает его

**Логика операций:**

**Первичное размещение (эмиссия):**
- Типы операций: `PRIMARY_INPUT`, `EMISSION`, `EMISSION_PLACEMENT`
- Требуется: `holderToId` (держатель-получатель), `emissionId`
- Что происходит:
  1. Проверка: `emission.count >= quantity`
  2. Уменьшение остатка: `emission.count -= quantity`
  3. Создание/обновление `Security` у получателя
  4. Если у держателя уже есть ЦБ этой эмиссии - увеличивается `quantity`, иначе создается новая запись

**Передача акций:**
- Типы операций: `SALE`, `DONATION`, `INHERITANCE`, `EXCHANGE`, и т.д.
- Требуется: `holderFromId`, `holderToId`, `emissionId`
- Что происходит:
  1. Проверка доступного баланса у отправителя
  2. Уменьшение количества у отправителя
  3. Создание/увеличение количества у получателя

**Блокировка акций:**
- Типы операций: `LOCKING`, `ARREST`
- Требуется: `holderToId` (держатель, у которого блокируются акции), `holderFromId` должен быть `null`
- Что происходит:
  1. Поиск `Security` по `holderToId`, `emitentId`, `emissionId`
  2. Проверка доступного количества: `available = total - blocked - pledged`
  3. Создание/обновление `SecurityBlock` (запись о блокировке)
  4. Уменьшение `quantity` у `Security` (заблокированные акции изымаются из обращения)
  5. Доступные акции для операций = `quantity - blocked - pledged`

**Снятие блокировки:**
- Типы операций: `UNBLOCKING`, `ARREST_REMOVAL`
- Требуется: `holderToId` (держатель, у которого снимается блокировка), `holderFromId` должен быть `null`
- Что происходит:
  1. Поиск `Security` и связанного `SecurityBlock`
  2. Проверка количества заблокированных акций
  3. Уменьшение/удаление `SecurityBlock`
  4. Увеличение `quantity` у `Security` (акции возвращаются в обращение)

**Залог акций:**
- Типы операций: `PLEDGE`
- Требуется: `holderFromId` (залогодатель), `holderToId` (залогодержатель)
- Что происходит: создается запись `SecurityPledge`, доступные акции уменьшаются

**Ответ (201 Created):** Созданная транзакция с полными данными

**Ошибки:**
- `400 Bad Request` - Ошибка валидации или недостаточно доступных акций

---

## 💰 Дивиденды (Dividends)

### GET `/api/dividends`

Получить список дивидендов с фильтрацией.

**Query параметры:**
- `emitentId` (number, опционально) - Фильтр по эмитенту
- `startDate` (string, опционально) - Начальная дата (ISO 8601)
- `endDate` (string, опционально) - Конечная дата (ISO 8601)

**Пример:** `GET /api/dividends?emitentId=1&startDate=2024-01-01T00:00:00.000Z`

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "title": "Дивиденды за 2024 год",
    "type": 1,
    "emitentId": 1,
    "sharePrice": 100,
    "percent": 5,
    "amountShare": 10000,
    "amountShareCredited": 1000000,
    "amountShareDebited": 50000,
    "amountPay": 950000,
    "monthYear": "2024-12",
    "dateCloseReestr": "2024-12-31T23:59:59.999Z",
    "emitent": {
      "id": 1,
      "fullName": "ООО \"Пример\""
    }
  }
]
```

**Примечание:** Поля `emissionTypeId`, `holderTypeId`, `districtId` используются только для фильтрации при создании дивидендов, но не сохраняются в БД. Вычисляемые поля:
- `amountShare` - общее количество акций
- `amountShareCredited` - начисленная сумма (amountShare * sharePrice)
- `amountShareDebited` - удержанная сумма (налог, если type = 1)
- `amountPay` - сумма к выплате

### GET `/api/dividends/:id`

Получить дивиденды по ID с транзакциями.

**Параметры:**
- `id` (path, number) - ID дивидендов

**Ответ (200 OK):**
```json
{
  "id": 1,
  "title": "Дивиденды за 2024 год",
  "type": 1,
  "emitentId": 1,
  "sharePrice": 100,
  "percent": 5,
  "amountShare": 10000,
  "amountShareCredited": 1000000,
  "amountShareDebited": 50000,
  "amountPay": 950000,
  "monthYear": "2024-12",
  "dateCloseReestr": "2024-12-31T23:59:59.999Z",
  "emitent": {
    "id": 1,
    "fullName": "ООО \"Пример\""
  },
  "transactions": [
    {
      "id": 1,
      "shareCount": 1000,
      "percent": 5,
      "shareCredited": 100000,
      "shareDebited": 5000,
      "amountPay": 95000,
      "holder": {
        "id": 1,
        "name": "Иванов Иван Иванович"
      }
    }
  ]
}
```

### POST `/api/dividends`

Начислить дивиденды держателям акций.

**Запрос:**
```json
{
  "title": "Дивиденды за 2024 год",
  "type": 1,
  "emitentId": 1,
  "emissionTypeId": 1,
  "holderTypeId": 1,
  "districtId": null,
  "sharePrice": 100,
  "percent": 5,
  "monthYear": "2024-12",
  "dateCloseReestr": "2024-12-31T23:59:59.999Z"
}
```

**Поля:**
- `title` (string, **обязательно**) - Название
- `type` (integer, **обязательно**, > 0) - Тип дивиденда
- `emitentId` (integer, **обязательно**, > 0) - ID эмитента
- `emissionTypeId` (integer, **обязательно**, > 0) - ID типа эмиссии
- `holderTypeId` (integer, **обязательно**, > 0) - ID типа держателя
- `districtId` (integer, опционально, > 0) - ID региона (для фильтрации)
- `sharePrice` (number, **обязательно**, > 0) - Цена акции
- `percent` (number, опционально, >= 0) - Процент
- `monthYear` (string, **обязательно**) - Месяц/год (формат: "YYYY-MM")
- `dateCloseReestr` (string, **обязательно**) - Дата закрытия реестра (ISO 8601)

**Ответ (201 Created):**
```json
{
  "dividend": {
    "id": 1,
    "title": "Дивиденды за 2024 год",
    "type": 1,
    "emitentId": 1,
    "sharePrice": 100,
    "percent": 5,
    "amountShare": 10000,
    "amountShareCredited": 1000000,
    "amountShareDebited": 50000,
    "amountPay": 950000,
    "monthYear": "2024-12",
    "dateCloseReestr": "2024-12-31T23:59:59.999Z"
  },
  "transactions": [
    {
      "id": 1,
      "dividendId": 1,
      "holderId": 1,
      "shareCount": 1000,
      "percent": 5,
      "shareCredited": 100000,
      "shareDebited": 5000,
      "amountPay": 95000
    }
  ]
}
```

**Примечание:** При создании дивидендов система автоматически:
- Фильтрует держателей по `emissionTypeId`, `holderTypeId`, `districtId`
- Вычисляет суммы для каждого держателя
- Создает транзакции дивидендов для всех подходящих держателей

---

## 📊 Отчеты (Reports)

### GET `/api/reports/dashboard`

Получить общую статистику системы (dashboard).

**Ответ (200 OK):**
```json
{
  "totalEmitents": 10,
  "totalHolders": 150,
  "totalSecurities": 500,
  "totalTransactions": 1000,
  "recentTransactions": [...]
}
```

### GET `/api/reports/extract/:emitentId`

Выписка из реестра по эмитенту.

**Параметры:**
- `emitentId` (path, number) - ID эмитента

**Query параметры:**
- `emissionTypeId` (number, опционально) - Фильтр по типу эмиссии
- `emissionId` (number, опционально) - Фильтр по эмиссии
- `minPercent` (number, опционально) - Минимальный процент владения

**Пример:** `GET /api/reports/extract/1?emissionTypeId=1&minPercent=5`

**Ответ (200 OK):** Выписка из реестра с данными о держателях и их долях

### GET `/api/reports/owners/:emitentId`

Реестр собственников по эмитенту.

**Параметры:**
- `emitentId` (path, number) - ID эмитента

**Query параметры:**
- `emissionId` (number, опционально) - Фильтр по эмиссии
- `minPercent` (number, опционально) - Минимальный процент владения

**Ответ (200 OK):** Реестр собственников с расчетом процентов владения

### GET `/api/reports/account/:emitentId/:holderId`

Лицевой счет держателя по эмитенту.

**Параметры:**
- `emitentId` (path, number) - ID эмитента
- `holderId` (path, number) - ID держателя

**Ответ (200 OK):** Лицевой счет с историей всех транзакций по данному эмитенту

### GET `/api/reports/quarterly`

Квартальный отчет.

**Query параметры:**
- `year` (number, опционально) - Год
- `quarter` (number, опционально) - Квартал (1-4)

**Пример:** `GET /api/reports/quarterly?year=2024&quarter=1`

**Ответ (200 OK):** Квартальный отчет с агрегированной статистикой

### GET `/api/reports/blocked/:emitentId`

Список заблокированных ценных бумаг по эмитенту.

**Параметры:**
- `emitentId` (path, number) - ID эмитента

**Ответ (200 OK):** Список заблокированных ЦБ с информацией о держателях и транзакциях блокировки

### GET `/api/reports/pledged/:emitentId`

Список заложенных ценных бумаг по эмитенту.

**Параметры:**
- `emitentId` (path, number) - ID эмитента

**Ответ (200 OK):** Список заложенных ЦБ с информацией о держателях и транзакциях залога

---

## ❌ Обработка ошибок

Все ошибки возвращаются в едином формате:

```json
{
  "error": "Описание ошибки",
  "code": "ERROR_CODE",
  "statusCode": 400
}
```

### Коды статусов HTTP:

- `200 OK` - Успешный запрос
- `201 Created` - Ресурс создан
- `204 No Content` - Успешное удаление
- `400 Bad Request` - Ошибка валидации или бизнес-логики
- `401 Unauthorized` - Требуется аутентификация или неверный токен
- `404 Not Found` - Ресурс не найден
- `500 Internal Server Error` - Внутренняя ошибка сервера

### Типичные ошибки:

**Валидация:**
```json
{
  "error": "Логин обязателен",
  "code": "VALIDATION_ERROR",
  "statusCode": 400
}
```

**Недостаточно акций:**
```json
{
  "error": "Недостаточно доступных акций. Доступно: 850, запрошено: 1000",
  "code": "INSUFFICIENT_BALANCE",
  "statusCode": 400
}
```

**Не найдено:**
```json
{
  "error": "Эмитент с ID 999 не найден",
  "code": "NOT_FOUND",
  "statusCode": 404
}
```

**Не авторизован:**
```json
{
  "error": "Требуется аутентификация",
  "code": "UNAUTHORIZED",
  "statusCode": 401
}
```

---

## 🔑 Работа с JWT токеном

После успешного входа через `/api/auth/login`, сохраните токен и отправляйте его в заголовке всех последующих запросов:

```javascript
// Пример для JavaScript/TypeScript
const token = response.token; // из ответа /api/auth/login

fetch('/api/emitents', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

**Важно:** Токен имеет срок действия (по умолчанию 7 дней). При истечении токена необходимо повторно выполнить вход.

---

## 📝 Примечания

1. **Формат дат**: Все даты должны быть в формате ISO 8601: `2024-01-15T10:30:00.000Z`

2. **Частичное обновление**: При обновлении ресурсов (PUT) можно отправлять только изменяемые поля.

3. **Фильтрация**: Query параметры для фильтрации опциональны. Можно комбинировать несколько фильтров.

4. **Пагинация**: В текущей версии API пагинация не реализована. При необходимости запрашивайте все данные и выполняйте пагинацию на фронтенде.

5. **Баланс акций**: Баланс рассчитывается автоматически на основе всех транзакций. При каждой операции проверяется доступность акций.

---

## 📚 Дополнительная документация

Для интерактивной документации Swagger доступен по адресу:
- **Swagger UI**: `http://localhost:5000/api-docs` (или ваш production URL)
- **OpenAPI JSON**: `http://localhost:5000/openapi.json` (OpenAPI спецификация в формате JSON)
- **Swagger JSON**: `http://localhost:5000/api-docs.json` (альтернативный путь к OpenAPI спецификации)

В Swagger UI можно:
- Просмотреть все endpoints
- Увидеть схемы запросов и ответов
- Протестировать API прямо из браузера
- Авторизоваться через JWT токен

**OpenAPI JSON endpoints** (`/openapi.json` и `/api-docs.json`) полезны для:
- Интеграции с инструментами типа OpenAI
- Генерации клиентских SDK
- Импорта в Postman, Insomnia и другие API-клиенты
- Автоматизированной документации
