import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { errorHandler } from './middleware/error-handler';
import { config } from './config';
import { swaggerSpec } from './config/swagger';

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({ 
  origin: config.CORS_ORIGIN === '*' ? true : config.CORS_ORIGIN,
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Registrar API Documentation',
}));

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

app.use('/api/auth', authRoutes);
app.use('/api/emitents', emitentsRoutes);
app.use('/api/emissions', emissionsRoutes);
app.use('/api/holders', holdersRoutes);
app.use('/api/securities', securitiesRoutes);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/dividends', dividendsRoutes);
app.use('/api/reports', reportsRoutes);

// Error handling (must be last)
app.use(errorHandler);

export default app;