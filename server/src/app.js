import express from 'express';
import { pinoHttp } from 'pino-http';
import { errorHandler } from './errorHandler.js';
import { logger } from './logger.js';
import { api } from './routes/api.js';

export const app = express();

app.use(pinoHttp({ logger }));
app.use(express.json({ limit: '100kb' }));
app.use(api);
app.use((req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: `No route ${req.method} ${req.path}` } }));
app.use(errorHandler);
