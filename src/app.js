import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';
import config from './config/index.js';
import logger from './config/logger.js';
import rootRouter from './routes/index.js';
import { apiLimiter } from './middlewares/rateLimit.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';
import ApiError from './utils/ApiError.js';

const app = express();

// 1. Attach Helmet security headers
app.use(helmet());

// 2. Setup CORS configuration with explicit credential origins
const corsOptions = {
  origin: config.clientUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));

// 3. Traffic Rate Limiting on generic API prefixes
app.use('/api', apiLimiter);

// 4. Request body parser with custom rawBody verifier for Stripe webhooks signature verification
app.use(
  express.json({
    limit: '20mb',
    verify: (req, res, buf) => {
      if (req.originalUrl.includes('/webhook')) {
        req.rawBody = buf; // Preserve original binary string buffer
      }
    },
  })
);

app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// 5. Sanitize database payloads against NoSQL Injection attacks
app.use(mongoSanitize());

// 6. Bind HTTP request events logging (directed through Winston)
const morganFormat = config.env === 'production' ? 'combined' : 'dev';
app.use(
  morgan(morganFormat, {
    stream: { write: (message) => logger.http(message.trim()) },
  })
);

// 7. Mount Central Router namespaces
app.use(`/api/${config.apiVersion}`, rootRouter);

// Base health indicator route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', env: config.env, time: new Date() });
});

// 8. Catch 404 Route Not Found errors
app.use((req, res, next) => {
  next(new ApiError(404, `Resource path '${req.originalUrl}' not found on this server.`));
});

// 9. Bind Global Error Handler middleware (catches all validation, Mongoose, system exceptions)
app.use(errorHandler);

export default app;
