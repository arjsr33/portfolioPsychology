import compression from 'compression';
import cors from 'cors';
import crypto from 'crypto';
import dotenv from 'dotenv';
import 'express-async-errors';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';

import { checkDatabaseHealth } from './config/database.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import logger from './utils/logger.js';

import apiRoutes from './routes/api.js';
import consciousnessRoutes from './routes/consciousness.js';
import demoRoutes from './routes/demo.js';
import psychologyRoutes from './routes/psychology.js';

dotenv.config();

const app = express();

const parseAllowedOrigins = () => {
  const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.NODE_ENV !== 'production') {
    configuredOrigins.push('http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:5173');
  }

  return [...new Set(configuredOrigins)];
};

const allowedOrigins = parseAllowedOrigins();

app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.locals.cspNonce = crypto.randomBytes(16).toString('base64');
  next();
});

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        styleSrc: ["'self'", (req, res) => `'nonce-${res.locals.cspNonce}'`],
        scriptSrc: ["'self'", (req, res) => `'nonce-${res.locals.cspNonce}'`],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'https:', 'data:']
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      if (process.env.NODE_ENV !== 'production' && allowedOrigins.length === 0) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-ID']
  })
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 120 : 1000,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many requests from this IP, please try again later.'
    },
    skip: (req) => process.env.NODE_ENV !== 'production' && (req.path === '/health' || req.path.startsWith('/demo'))
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(compression());

if (process.env.NODE_ENV === 'production') {
  app.use(
    morgan('combined', {
      stream: {
        write: (message) => logger.info(message.trim())
      }
    })
  );
} else {
  app.use(morgan('dev'));
}

app.get('/health', async (req, res) => {
  const database = await checkDatabaseHealth();

  res.status(200).json({
    status: database.isConnected ? 'OK' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '2.0.0',
    memory: {
      used: Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100,
      total: Math.round((process.memoryUsage().heapTotal / 1024 / 1024) * 100) / 100
    },
    database
  });
});

app.use('/api', apiRoutes);
app.use('/api/consciousness', consciousnessRoutes);
app.use('/api/psychology', psychologyRoutes);
app.use('/demo', demoRoutes);

app.get('/', (req, res) => {
  res.json({
    name: 'Portfolio Psychology Backend',
    version: '2.0.0',
    description: 'Backend services for the psychology-themed portfolio.',
    endpoints: {
      health: '/health',
      status: '/api/status',
      summary: '/api/summary',
      demo: '/demo'
    }
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
