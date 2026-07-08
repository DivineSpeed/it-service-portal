import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import v1Router from './routes/v1.js';
import { apiRateLimit } from './middleware/rateLimit.js';

const app = express();

// ─── Security & Parsing Middleware ────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,   // required for cookies to be sent cross-origin
}));
app.use(express.json());
app.use(cookieParser());  // parse Cookie header into req.cookies
app.use(morgan('dev'));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1', apiRateLimit, v1Router);

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  console.error(`[Error] ${status} — ${message}`);
  if (err.stack && process.env.NODE_ENV !== 'production') console.error(err.stack);
  res.status(status).json({
    success: false,
    error: {
      message,
      ...(err.code && { code: err.code }),   // machine-readable code for frontend i18n
      ...(err.fields && { fields: err.fields }),
      ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    },
  });
});

export default app;
