import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { errorHandler } from './middleware/error-handler';
import { config } from './config';
import { swaggerSpec } from './config/swagger';

const app = express();

// Security middleware
// В development режиме отключаем строгие заголовки для работы Swagger UI по HTTP
app.use(helmet({
  contentSecurityPolicy: config.NODE_ENV === 'production' ? undefined : false,
  crossOriginOpenerPolicy: config.NODE_ENV === 'production' ? { policy: 'same-origin' } : false,
  crossOriginResourcePolicy: config.NODE_ENV === 'production' ? { policy: 'cross-origin' } : false,
  crossOriginEmbedderPolicy: config.NODE_ENV === 'production' ? undefined : false,
  strictTransportSecurity: config.NODE_ENV === 'production' ? undefined : false,
  originAgentCluster: false,
}));
// CORS настройки
app.use(cors({ 
  origin: (origin, callback) => {
    // Разрешаем все origins в development или если CORS_ORIGIN = '*'
    if (config.NODE_ENV === 'development' || config.CORS_ORIGIN === '*') {
      callback(null, true);
    } else {
      const allowedOrigins = config.CORS_ORIGIN.split(',').map(o => o.trim());
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  exposedHeaders: ['Content-Type'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Обработка OPTIONS запросов для CORS preflight
app.options('*', cors());

// Логирование для отладки CORS (только в development)
if (config.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    if (req.method === 'OPTIONS') {
      console.log(`[CORS] OPTIONS request to ${req.path}`, {
        origin: req.headers.origin,
        'access-control-request-method': req.headers['access-control-request-method'],
      });
    }
    next();
  });
}

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Swagger documentation
// Middleware для заголовков (без редиректов — открывать строго http://localhost:5000/api-docs без слэша в конце)
app.use('/api-docs', (req, res, next) => {
  const originalSetHeader = res.setHeader.bind(res);
  res.setHeader = function(name: string, value: string | number | string[]) {
    const nameLower = name.toLowerCase();
    if (
      nameLower === 'cross-origin-opener-policy' ||
      nameLower === 'cross-origin-embedder-policy' ||
      nameLower === 'origin-agent-cluster' ||
      nameLower === 'strict-transport-security'
    ) {
      return res;
    }
    return originalSetHeader(name, value);
  };
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:;");
  next();
});

const swaggerOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Registrar API Documentation',
  customCssUrl: false, // Отключаем внешние CSS
  customJs: false, // Отключаем внешние JS
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    url: '/api-docs.json', // Используем относительный URL
    deepLinking: true,
    displayOperationId: false,
    defaultModelsExpandDepth: 1,
    defaultModelExpandDepth: 1,
    supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
  },
};

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerOptions));

// OpenAPI JSON endpoints (for OpenAI and other tools)
app.get('/openapi.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.json(swaggerSpec);
});

app.get('/api-docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.json(swaggerSpec);
});

// API routes
import authRoutes from './modules/auth/auth.routes';
import emitentsRoutes from './modules/emitents/emitents.routes';
import emissionsRoutes from './modules/emissions/emissions.routes';
import holdersRoutes from './modules/holders/holders.routes';
import securitiesRoutes from './modules/securities/securities.routes';
import transactionsRoutes from './modules/transactions/transactions.routes';
import dividendsRoutes from './modules/dividends/dividends.routes';
import reportsRoutes from './modules/reports/reports.routes';
import documentsRoutes from './modules/documents/documents.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import certificatesRoutes from './modules/certificates/certificates.routes';
import depositOrdersRoutes from './modules/deposits/deposit-orders.routes';
import journalRoutes from './modules/journal/journal.routes';
import usersRoutes from './modules/users/users.routes';

app.use('/api/auth', authRoutes);
app.use('/api/emitents', emitentsRoutes);
app.use('/api/emissions', emissionsRoutes);
app.use('/api/holders', holdersRoutes);
app.use('/api/securities', securitiesRoutes);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/dividends', dividendsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/documents/incoming', documentsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/deposits/orders', depositOrdersRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/users', usersRoutes);

// Error handling (must be last)
app.use(errorHandler);

export default app;