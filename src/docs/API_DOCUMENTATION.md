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

---

## 👤 Держатели (Holders)

### GET `/api/holders`

Получить список всех держателей.

**Query параметры:**
- `holderRole` (string, опционально) - Фильтр по роли: `OWNER`, `NOMINAL`, `MANAGER`, `PLEDGEE`
- `isNominalHolder` (string, опционально) - Фильтр по номинальным держателям: `true`/`false`
- `isManager` (string, опционально) - Фильтр по управляющим: `true`/`false`
- `page` (string, опционально) - Номер страницы (для пагинации)
- `limit` (string, опционально) - Количество записей на странице (для пагинации)

**Примеры:**
- `GET /api/holders?holderRole=NOMINAL`
- `GET /api/holders?isNominalHolder=true`
- `GET /api/holders?page=1&limit=10`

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

### GET `/api/holders/:id/balance`

Получить баланс держателя по ценным бумагам. По каждой позиции (эмитент/эмиссия) возвращаются: всего (total), заблокировано (blocked), в залоге (pledged), доступно для операций (available). В конце — сводка по всем позициям.

**Параметры:**
- `id` (path, number) - ID держателя
- `emitentId` (query, number, опционально) - Фильтр по эмитенту (только позиции этого эмитента)

**Пример:** `GET /api/holders/5/balance`  
**Пример с эмитентом:** `GET /api/holders/5/balance?emitentId=1`

**Ответ (200 OK):**
```json
{
  "holderId": 5,
  "positions": [
    {
      "securityId": 10,
      "emitent": { "id": 1, "fullName": "ООО «Пример»", "shortName": "Пример" },
      "emission": { "id": 1, "regNumber": "1-1", "type": { "name": "Простые" } },
      "quantity": 1000,
      "balance": {
        "total": 1000,
        "blocked": 200,
        "pledged": 0,
        "available": 800
      }
    }
  ],
  "summary": {
    "totalQuantity": 1000,
    "totalBlocked": 200,
    "totalPledged": 0,
    "totalAvailable": 800
  }
}
```

### GET `/api/holders/:id/dividends`

Получить список дивидендов одного держателя (дивиденды, по которым у держателя есть начисление).

**Параметры:**
- `id` (path, number) - ID держателя

**Query параметры:**
- `emitentId` (number, опционально) - Фильтр по эмитенту
- `startDate` (string, опционально) - Начальная дата (ISO 8601)
- `endDate` (string, опционально) - Конечная дата (ISO 8601)
- `page`, `limit` (опционально) - Пагинация

**Пример:** `GET /api/holders/5/dividends`  
**Пример с фильтрами:** `GET /api/holders/5/dividends?emitentId=1&page=1&limit=20`

**Ответ (200 OK):** Как у `GET /api/dividends` при передаче `holderId`: массив дивидендов (или объект с пагинацией), в каждом дивиденде в `transactions` — только транзакция этого держателя.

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
- `email` (string, опционально) - Email (валидный формат)
- `passportType` (string, опционально) - Тип паспорта
- `passportNumber` (string, опционально) - Номер паспорта
- `passportAgency` (string, опционально) - Орган выдачи
- `inn` (string, опционально) - ИНН
- `typeId` (integer, **обязательно**, > 0) - ID типа держателя
- `statusId` (integer, опционально, > 0) - ID статуса
- `districtId` (integer, опционально, > 0) - ID региона (подразделения)
- `holderRole` (enum, опционально) - Роль держателя: `OWNER`, `NOMINAL`, `MANAGER`, `PLEDGEE`
- `isNominalHolder` (boolean, опционально) - Является ли номинальным держателем
- `isManager` (boolean, опционально) - Является ли управляющим
- `depositoryId` (integer, опционально, > 0) - ID депозитария (если указан, должен существовать)

**Ответ (201 Created):** Созданный держатель

### PUT `/api/holders/:id`

Обновить держателя.

**Параметры:**
- `id` (path, number) - ID держателя

**Запрос:** Частичное обновление

**Ответ (200 OK):** Обновленный держатель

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

**Параметры:**
- `id` (path, number) - ID статуса

**Запрос:**
```json
{
  "name": "Обновленное название"
}
```

**Ответ (200 OK):** Обновленный статус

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

**Параметры:**
- `id` (path, number) - ID региона

**Запрос:**
```json
{
  "name": "Обновленное название"
}
```

**Ответ (200 OK):** Обновленный регион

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
- `incomingDocumentIds` (array of integer, опционально) - Массив ID уже созданных входящих документов для привязки к транзакции

**Привязка входящих документов:**
- Входящие документы создаются отдельно через API входящих документов (`POST /api/documents/incoming`).
- При создании транзакции можно передать массив `incomingDocumentIds` — ID уже созданных документов.
- Система привязывает выбранные документы к созданной транзакции, устанавливает статус `PROCESSED` и дату обработки.
- Документ должен существовать и не быть привязан к другой транзакции; иначе вернётся ошибка 400.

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

**Ответ (201 Created):** Созданная транзакция с полными данными, включая массив `incomingDocuments` (если при создании были указаны `incomingDocumentIds`).

**Пример ответа с привязанными входящими документами:**
```json
{
  "id": 123,
  "operationId": 1,
  "quantity": 100,
  "incomingDocuments": [
    {
      "id": 45,
      "incomingNumber": "IN-2026-000001",
      "documentName": "Передаточное распоряжение №123",
      "status": "PROCESSED"
    }
  ],
  ...
}
```

**Ошибки:**
- `400 Bad Request` - Ошибка валидации, недостаточно доступных акций, входящий документ не найден или уже привязан к другой транзакции

---

## 💰 Дивиденды (Dividends)

### GET `/api/dividends`

Получить список дивидендов с фильтрацией.

**Query параметры:**
- `emitentId` (number, опционально) - Фильтр по эмитенту
- `holderId` (number, опционально) - Фильтр по держателю: только дивиденды, по которым есть начисление этому держателю (в ответе у каждого дивиденда в `transactions` — только транзакция этого держателя)
- `startDate` (string, опционально) - Начальная дата (ISO 8601)
- `endDate` (string, опционально) - Конечная дата (ISO 8601)
- `page`, `limit` (опционально) - Пагинация

**Пример:** `GET /api/dividends?emitentId=1&startDate=2024-01-01T00:00:00.000Z`

**Пример (дивиденды одного держателя):** `GET /api/dividends?holderId=5`

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "title": "Дивиденды за 2024 год",
    "withTax": true,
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

**Примечание:** Поля `emissionTypeId`, `holderTypeId`, `districtId` используются только для фильтрации при создании дивидендов (все опциональны, кроме `emissionTypeId`), в БД не сохраняются. Вычисляемые поля:
- `amountShare` - общее количество акций
- `amountShareCredited` - начисленная сумма (amountShare * sharePrice)
- `amountShareDebited` - удержанная сумма (налог, если withTax = true)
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
  "withTax": true,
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

**Запрос (все акционеры по типу эмиссии):**
```json
{
  "title": "Дивиденды за 2024 год",
  "withTax": true,
  "emitentId": 1,
  "emissionTypeId": 1,
  "sharePrice": 100,
  "percent": 5,
  "monthYear": "2024-12",
  "dateCloseReestr": "2024-12-31T23:59:59.999Z"
}
```

**Запрос (с фильтром по типу держателя и региону):**
```json
{
  "title": "Дивиденды за 2024 год",
  "withTax": true,
  "emitentId": 1,
  "emissionTypeId": 1,
  "holderTypeId": 1,
  "districtId": 2,
  "sharePrice": 100,
  "percent": 5,
  "monthYear": "2024-12",
  "dateCloseReestr": "2024-12-31T23:59:59.999Z"
}
```

**Поля:**
- `title` (string, **обязательно**) - Название
- `withTax` (boolean, **обязательно**) - С удержанием налога (`true`) или без (`false`)
- `emitentId` (integer, **обязательно**, > 0) - ID эмитента
- `emissionTypeId` (integer, **обязательно**, > 0) - ID типа эмиссии (обыкновенные/привилегированные и т.д.)
- `holderTypeId` (integer, опционально, > 0) - ID типа держателя; если не указан — в расчёт попадают **все** акционеры по выбранной эмиссии
- `districtId` (integer, опционально, > 0) - ID региона; если указан — только держатели из этого региона
- `sharePrice` (number, **обязательно**, > 0) - Сумма дивидендов на одну акцию
- `percent` (number, опционально, >= 0) - Процент удержания (налог); обязателен при `withTax: true` для расчёта
- `monthYear` (string, **обязательно**) - Месяц/год (формат: "YYYY-MM")
- `dateCloseReestr` (string, **обязательно**) - Дата закрытия реестра (ISO 8601)

**Ответ (201 Created):**
```json
{
  "dividend": {
    "id": 1,
    "title": "Дивиденды за 2024 год",
    "withTax": true,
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
- Выбирает все ценные бумаги эмитента с указанным типом эмиссии (`emissionTypeId`)
- При указании `holderTypeId` — оставляет только держателей этого типа; при отсутствии — учитываются все акционеры
- При указании `districtId` — дополнительно фильтрует по региону держателя
- Считает для каждого держателя: количество акций, начисленную сумму, удержание (при `withTax`), сумму к выплате
- Создаёт одну запись дивиденда и по одной транзакции на каждого подходящего держателя

#### Пошаговая инструкция: начисление дивидендов

1. **Подготовка данных**
   - Узнайте ID эмитента (`GET /api/emitents`) и ID типа эмиссии (`GET /api/emission-types`).
   - Определите сумму дивидендов на одну акцию (`sharePrice`) и при необходимости процент удержания (`percent`).
   - Выберите дату закрытия реестра (`dateCloseReestr`) в формате ISO 8601.

2. **Варианты расчёта**
   - **Все акционеры:** не передавайте `holderTypeId` и `districtId`. В расчёт попадут все держатели ценных бумаг выбранного типа эмиссии этого эмитента.
   - **Только физлица:** передайте `holderTypeId` с ID типа «Физическое лицо» (значение из справочника типов держателей).
   - **Только определённый регион:** передайте `holderTypeId` и при необходимости `districtId` для ограничения по региону.

3. **Отправка запроса**
   - `POST /api/dividends` с телом из примера выше.
   - Заголовок: `Authorization: Bearer <token>`, `Content-Type: application/json`.

4. **Результат**
   - В ответе — созданный объект `dividend` (сводные суммы по всем отобранным держателям) и массив `transactions` — по одной строке на каждого акционера с его долей и суммой к выплате.
   - Детали по конкретному начислению: `GET /api/dividends/:id` (вернёт дивиденд и все транзакции с данными держателей).

5. **Ошибки**
   - `400 Bad Request` с текстом «Акционеры не найдены по указанным критериям» — по заданным фильтрам нет ни одной ценной бумаги; ослабьте фильтры (уберите `holderTypeId` или `districtId`) или проверьте данные эмитента и эмиссий.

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

### GET `/api/reports/extract/:emitentId/:holderId`

Выписка из реестра. Обязательны эмитент и держатель. Возвращает данные эмитента, данные держателя, список эмиссий акций с балансом и процентом от выпуска, акции принятые в залог.

**Расчёт процента в выписке:**  
- `totalIssued` — объём выпуска эмиссии (`emission.startCount`).  
- `percentOfTotal` — **доля от выпуска**: `(quantity / totalIssued) × 100` (сколько процентов от всех выпущенных акций этой эмиссии принадлежит держателю).

**Параметры:**
- `emitentId` (path, number) - ID эмитента
- `holderId` (path, number) - ID держателя

**Пример:** `GET /api/reports/extract/1/5`

**Ответ (200 OK):**
```json
{
  "emitent": {
    "id": 1,
    "fullName": "ООО «Пример»",
    "shortName": "Пример",
    "directorCompany": "...",
    "legalAddress": "...",
    "postalAddress": "...",
    "phoneNumber": "...",
    "email": "...",
    "bankName": "...",
    "bankAccount": "...",
    "idNumber": "...",
    "capital": 1000000,
    "contractDate": "..."
  },
  "holder": {
    "id": 5,
    "name": "Иванов Иван Иванович",
    "actualAddress": "...",
    "legalAddress": "...",
    "type": { "id": 1, "name": "Физ. лицо" },
    "status": { ... },
    "district": { ... },
    ...
  },
  "emissions": [
    {
      "securityId": 10,
      "emission": { "id": 1, "regNumber": "1-1", "nominal": 100, "type": { "name": "Простые" } },
      "quantity": 1000,
      "totalIssued": 10000,
      "percentOfTotal": 10,
      "purchasedDate": "2024-01-15T00:00:00.000Z",
      "balance": {
        "total": 1000,
        "blocked": 200,
        "pledged": 0,
        "available": 800
      }
    }
  ],
  "acceptedInPledge": [
    {
      "pledgeId": 1,
      "pledgerId": 7,
      "pledgerName": "Петров П.П.",
      "emission": { "id": 1, "regNumber": "1-1", "nominal": 100, "type": { "name": "Простые" } },
      "pledgedQuantity": 150,
      "totalIssued": 10000,
      "percentOfTotal": 1.5
    }
  ]
}
```

### GET `/api/reports/transfer-order/:transactionId`

Отчёт для передаточного распоряжения. Данные берутся из транзакции передачи: эмитент (обязательно), кто передал (holderFrom), кто принял (holderTo), передаваемые ценные бумаги (эмиссия, количество, вид операции, дата договора), привязанные входящие документы.

**Параметры:**
- `transactionId` (path, number) - ID транзакции (должна быть операцией передачи: купля-продажа, дарение, передача и т.д.)

**Пример:** `GET /api/reports/transfer-order/123`

**Ответ (200 OK):**
```json
{
  "emitent": {
    "id": 1,
    "fullName": "ООО «Пример»",
    "shortName": "Пример",
    "directorCompany": "...",
    "legalAddress": "...",
    "postalAddress": "...",
    "phoneNumber": "...",
    "email": "...",
    "bankName": "...",
    "bankAccount": "...",
    "idNumber": "..."
  },
  "holderFrom": {
    "id": 5,
    "name": "Иванов Иван Иванович",
    "actualAddress": "...",
    "legalAddress": "...",
    "type": { "id": 1, "name": "Физ. лицо" },
    "status": { ... },
    "district": { ... }
  },
  "holderTo": {
    "id": 7,
    "name": "Петров Петр Петрович",
    ...
  },
  "securities": [
    {
      "emission": { "id": 1, "regNumber": "1-1", "nominal": 100, "type": { "name": "Простые" } },
      "quantity": 500,
      "operation": "Купля-продажа",
      "operationCode": "SALE",
      "contractDate": "2025-01-15T00:00:00.000Z",
      "amount": 50000,
      "isExchange": false
    }
  ],
  "contractDate": "2025-01-15T00:00:00.000Z",
  "incomingDocuments": [
    { "id": 1, "incomingNumber": "IN-2025-000001", "documentName": "Передаточное распоряжение", "receivedDate": "...", "content": "...", "status": "PROCESSED" }
  ]
}
```

**Ошибки:**
- `400` - Транзакция не является передачей (нет holderFrom/holderTo или operation.group !== 'transfer')
- `404` - Транзакция не найдена

### GET `/api/reports/owners/:emitentId`

Реестр собственников по эмитенту и акции, принятые в залог.

**Параметры:**
- `emitentId` (path, number) - ID эмитента

**Query параметры:**
- `emissionId` (number, опционально) - Фильтр по эмиссии
- `minPercent` (number, опционально) - Минимальный процент владения

**Ответ (200 OK):** Объект с двумя полями:
- `owners` — реестр собственников (список позиций с процентами, паспорт, адрес)
- `acceptedInPledge` — акции, принятые в залог

**Расчёт процентов в реестре собственников (owners):**  
- `percentage` — **доля среди размещённых в выборке**: `(quantity / сумма quantity по всем строкам реестра) × 100`. Показывает, какой процент от общего количества акций в списке принадлежит этому держателю.  
- `totalIssued` — объём выпуска эмиссии (`emission.startCount`).  
- `percentOfTotal` — **доля от выпуска** (как в выписке): `(quantity / totalIssued) × 100` — сколько процентов от выпущенных акций этой эмиссии у держателя.

Таким образом, в выписке и в реестре `percentOfTotal` считается одинаково (от выпуска); разница только у `percentage` в реестре (от суммы в выборке).

```json
{
  "owners": [
    {
      "id": 1,
      "holderId": 5,
      "holderName": "Иванов И.И.",
      "holderType": { "id": 1, "name": "Физ. лицо" },
      "country": "Россия",
      "commonQuantity": 1000,
      "commonNominal": 100000,
      "preferredQuantity": 0,
      "preferredNominal": 0,
      "percentage": 10.5,
      "totalIssued": 10000,
      "percentOfTotal": 10,
      "balance": { "total": 1000, "blocked": 0, "pledged": 200, "available": 800 },
      "passport": "...",
      "address": "..."
    }
  ],
  "acceptedInPledge": [
    {
      "pledgeId": 1,
      "pledgeeId": 7,
      "pledgeeName": "ООО Залогодержатель",
      "pledgerId": 5,
      "pledgerName": "Иванов И.И.",
      "emission": { "id": 1, "regNumber": "1-1", "nominal": 100, "type": { "name": "Простые" } },
      "pledgedQuantity": 200
    }
  ]
}
```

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

## 📄 Входящие документы (Incoming Documents)

Журнал учета входящих документов согласно Положению о ведении реестра (п. 86, 277). Документы ведутся **по эмитенту** (`emitentId`): каждый документ привязан к эмитенту, нумерация входящих номеров (IN-{ГОД}-{НОМЕР}) уникальна в рамках эмитента.

### Статусы входящих документов

| Код | Название | Описание |
|-----|----------|----------|
| `PENDING` | Ожидает обработки | Документ зарегистрирован в системе и ожидает обработки. Документ еще не привязан к транзакции. |
| `PROCESSED` | Обработан | Документ успешно обработан и привязан к транзакции. Операция по документу выполнена в реестре. |
| `REJECTED` | Отклонен | Документ отклонен. Причины: несоответствие требованиям, недостающие данные, отказ эмитента или другие основания для отклонения. |

**Жизненный цикл:** при создании → `PENDING` → при привязке к транзакции → `PROCESSED`, либо вручную → `REJECTED`.

### GET `/api/documents/statuses`

Получить справочник статусов входящих документов с описаниями (для отображения в UI).

**Ответ (200 OK):**
```json
[
  {
    "code": "PENDING",
    "name": "Ожидает обработки",
    "description": "Документ зарегистрирован в системе и ожидает обработки. Документ еще не привязан к транзакции.",
    "color": "warning"
  },
  {
    "code": "PROCESSED",
    "name": "Обработан",
    "description": "Документ успешно обработан и привязан к транзакции. Операция по документу выполнена в реестре.",
    "color": "success"
  },
  {
    "code": "REJECTED",
    "name": "Отклонен",
    "description": "Документ отклонен. Причины: несоответствие требованиям, недостающие данные, отказ эмитента или другие основания для отклонения.",
    "color": "error"
  }
]
```

---

### GET `/api/documents/incoming`

Получить список входящих документов с фильтрацией.

**Query параметры:**
- `emitentId` (number, опционально) - Фильтр по эмитенту (рекомендуется указывать для выборки документов по реестру)
- `status` (string, опционально) - Фильтр по статусу: `PENDING`, `PROCESSED`, `REJECTED` (см. таблицу статусов выше)
- `fromHolderId` (number, опционально) - Фильтр по держателю-отправителю
- `startDate` (string, опционально) - Дата начала периода (ISO 8601)
- `endDate` (string, опционально) - Дата окончания периода (ISO 8601)

**Пример:** `GET /api/documents/incoming?emitentId=1&status=PENDING`

**Ответ (200 OK):**
```json
[
  {
    "id": 1,
    "emitentId": 1,
    "emitent": { "id": 1, "fullName": "ООО «Пример»", "shortName": "Пример" },
    "incomingNumber": "IN-2026-000001",
    "documentName": "Передаточное распоряжение №123",
    "receivedDate": "2026-01-27T10:00:00.000Z",
    "status": "PENDING",
    "fromHolder": {
      "id": 5,
      "name": "Иванов Иван Иванович"
    },
    "transaction": null
  }
]
```

---

### GET `/api/documents/incoming/:id`

Получить входящий документ по ID.

**Параметры:**
- `id` (path, number) - ID документа

**Ответ (200 OK):**
```json
{
  "id": 1,
  "incomingNumber": "IN-2026-000001",
  "documentName": "Передаточное распоряжение №123",
  "receivedDate": "2026-01-27T10:00:00.000Z",
  "status": "PROCESSED",
  "processedDate": "2026-01-27T11:00:00.000Z",
  "outgoingNumber": "OUT-2026-001",
  "processedBy": "Петров П.П.",
  "content": "Передача 100 акций",
  "fromHolder": {
    "id": 5,
    "name": "Иванов Иван Иванович"
  },
  "transaction": {
    "id": 123,
    "operation": {
      "name": "Купля-продажа"
    }
  }
}
```

**Ошибки:**
- `404 Not Found` - Документ не найден

---

### POST `/api/documents/incoming`

Создать новый входящий документ. Документ сохраняется по эмитенту (`emitentId`); входящий номер генерируется автоматически в рамках эмитента.

**Запрос:**
```json
{
  "emitentId": 1,
  "documentName": "Передаточное распоряжение №123",
  "receivedDate": "2026-01-27T10:00:00.000Z",
  "fromHolderId": 5,
  "content": "Передача 100 акций"
}
```

**Поля:**
- `emitentId` (number, **обязательно**) - ID эмитента, к реестру которого относится документ
- `documentName` (string, **обязательно**) - Наименование документа
- `receivedDate` (string, опционально) - Дата получения (ISO 8601). Если не указана, используется текущая дата
- `fromHolderId` (number, опционально) - ID держателя-отправителя
- `content` (string, опционально) - Краткое содержание документа

**Ответ (201 Created):** Созданный документ со статусом `PENDING` (в т.ч. поле `emitent`)

**Ошибки:**
- `400 Bad Request` - Ошибка валидации
- `404 Not Found` - Эмитент или держатель не найден (если указан `fromHolderId`)

---

### PUT `/api/documents/incoming/:id`

Обновить входящий документ (прикрепить к транзакции, изменить статус и т.д.).

**Параметры:**
- `id` (path, number) - ID документа

**Запрос:**
```json
{
  "status": "PROCESSED",
  "transactionId": 123,
  "processedDate": "2026-01-27T11:00:00.000Z",
  "outgoingNumber": "OUT-2026-001",
  "processedBy": "Петров П.П."
}
```

**Поля (все опциональны):**
- `status` (string) - Новый статус: `PENDING`, `PROCESSED`, `REJECTED` (см. таблицу статусов выше)
- `transactionId` (number) - ID транзакции, к которой прикрепляется документ
- `processedDate` (string) - Дата обработки (ISO 8601). Если статус меняется на `PROCESSED` и дата не указана, устанавливается текущая дата
- `outgoingNumber` (string) - Исходящий номер документа
- `processedBy` (string) - ФИО сотрудника, обработавшего документ

**Ответ (200 OK):** Обновленный документ с полными данными

**Ошибки:**
- `400 Bad Request` - Ошибка валидации
- `404 Not Found` - Документ или транзакция не найдены

**Важно:**
- Документ можно прикрепить только к одной транзакции (связь 1:1)
- При изменении статуса на `PROCESSED` автоматически устанавливается `processedDate`, если он не указан

---

## 📜 Сертификаты (Certificates)

### Статусы сертификатов

| Код | Название | Описание |
|-----|----------|----------|
| `VALID` | Действителен | Сертификат выдан и действителен. Держатель имеет действующий сертификат на указанное количество ценных бумаг. |
| `LOST` | Утрачен | Сертификат утрачен (утерян держателем). Может быть выдан новый сертификат взамен утраченного. |
| `CANCELLED` | Погашен | Сертификат погашен. Причины: обмен на новый, передача ценных бумаг, погашение акций и т.д. |
| `REPLACED` | Заменен | Сертификат был заменен новым. Применяется к утраченным, взамен которых выдан дубликат. |

**Жизненный цикл:** при выдаче → `VALID` → `LOST` (при утрате) → `REPLACED` (при выдаче дубликата); либо `VALID` → `CANCELLED` (при погашении).

### GET `/api/certificates/statuses`

Получить справочник статусов сертификатов с описаниями.

**Ответ (200 OK):** Массив объектов `{ code, name, description, color }` для каждого статуса (VALID, LOST, CANCELLED, REPLACED).

---

## 📦 Сводные приказы на депонирование (Deposit Orders)

### Статусы приказов на депонирование

| Код | Название | Описание |
|-----|----------|----------|
| `PENDING` | Ожидает обработки | Сводный приказ создан и ожидает обработки. Операции депонирования еще не выполнены. |
| `PROCESSED` | Обработан | Сводный приказ обработан. Все операции выполнены, транзакции созданы. |
| `REJECTED` | Отклонен | Приказ отклонен. Операции не выполнены. Причины: несоответствие требованиям, ошибки в данных. |

**Жизненный цикл:** при создании → `PENDING` → при обработке → `PROCESSED`, либо → `REJECTED`.

### GET `/api/deposits/statuses`

Получить справочник статусов сводных приказов с описаниями.

**Ответ (200 OK):** Массив объектов `{ code, name, description, color }` для каждого статуса (PENDING, PROCESSED, REJECTED).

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

6. **Справочники статусов**: Для отображения статусов в UI используйте endpoints:
   - `GET /api/documents/statuses` — статусы входящих документов (PENDING, PROCESSED, REJECTED)
   - `GET /api/certificates/statuses` — статусы сертификатов (VALID, LOST, CANCELLED, REPLACED)
   - `GET /api/deposits/statuses` — статусы сводных приказов (PENDING, PROCESSED, REJECTED)

---

## 📚 Просмотр и экспорт документации

### Как вывести документацию в браузере

1. Запустите сервер (например, `npm run dev`).
2. Откройте в браузере:
   - **Swagger UI**: `http://localhost:5000/api-docs`  
     Здесь отображаются все методы, параметры и **примеры значений** (path, query, описание периода).
3. В Swagger UI:
   - Разверните нужный метод (например, **Reports** → **GET /api/reports/owners/{emitentId}**).
   - В блоке **Parameters** видны примеры: `emitentId: 1`, `startDate: "2025-01-01"`, `endDate: "2025-12-31"` и т.д.
   - Нажмите **Try it out**, подставьте значения и **Execute** — можно сразу отправить запрос и увидеть ответ.

### Примеры запросов с параметрами (отчёты)

| Отчёт | Метод | Пример URL с параметрами |
|-------|--------|---------------------------|
| Реестр собственников | GET | `/api/reports/owners/1?startDate=2025-01-01&endDate=2025-12-31` |
| Реестр собственников (фильтры) | GET | `/api/reports/owners/1?emissionId=2&minPercent=5&startDate=2025-06-01&endDate=2025-06-30` |
| Реестр акционеров | GET | `/api/reports/shareholder-register/1?startDate=2025-01-01&endDate=2025-12-31` |
| Реестр владельцев именных ЦБ | GET | `/api/reports/nominal-holders/1?startDate=2025-01-01&endDate=2025-12-31` |
| Реестр по номерам ЦБ | GET | `/api/reports/nominal-holders-by-emission/1?emissionId=2&startDate=2025-01-01&endDate=2025-12-31` |
| Выписка из реестра | GET | `/api/reports/extract/1/5?startDate=2025-01-01&endDate=2025-12-31` |
| Лицевой счёт | GET | `/api/reports/account/1/5?startDate=2025-01-01&endDate=2025-12-31` |
| Регистрационный журнал | GET | `/api/reports/journal/1?startDate=2025-01-01&endDate=2025-12-31&emissionId=2` |
| Dashboard за период | GET | `/api/reports/dashboard?startDate=2025-01-01&endDate=2025-12-31` |
| Квартальный отчёт | GET | `/api/reports/quarterly?year=2025&quarter=1` или `?startDate=2025-01-01&endDate=2025-03-31` |

Полный базовый URL: `http://localhost:5000` (или ваш хост). Заголовок: `Authorization: Bearer <token>`.

### Экспорт спецификации (OpenAPI)

- **OpenAPI JSON**: `http://localhost:5000/openapi.json` — скачивание/копирование спецификации в формате JSON.
- **Swagger JSON**: `http://localhost:5000/api-docs.json` — тот же контент по альтернативному пути.

Эти URL можно использовать для:
- Импорта в **Postman**, **Insomnia** и другие API-клиенты (File → Import → Link).
- Генерации клиентских SDK.
- Печати или экспорта в PDF через сторонние сервисы (например, загрузка JSON на [editor.swagger.io](https://editor.swagger.io) и экспорт).

### Кратко

| Цель | Действие |
|------|----------|
| Посмотреть все методы и примеры параметров | Открыть `http://localhost:5000/api-docs` |
| Скачать спецификацию (JSON) | Открыть `http://localhost:5000/openapi.json` и сохранить страницу |
| Протестировать запрос с примерами | В Swagger UI нажать **Try it out** → подставить значения → **Execute** |
| Получить справочник статусов документов | `GET /api/documents/statuses` |
| Получить справочник статусов сертификатов | `GET /api/certificates/statuses` |
| Получить справочник статусов приказов на депонирование | `GET /api/deposits/statuses` |
