import dotenvFlow from 'dotenv-flow';
import { z } from 'zod';
import logger from './logger.js';

// Load environment files based on NODE_ENV
dotenvFlow.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  API_VERSION: z.string().default('v1'),
  CLIENT_URL: z.string().url().default('http://localhost:3000'),
  
  MONGODB_URI: z.string().min(1, 'MongoDB connection URI is required'),
  
  JWT_ACCESS_SECRET: z.string().min(10, 'JWT Access Secret is required and must be secure'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(10, 'JWT Refresh Secret is required and must be secure'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),
  
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000), // 15 mins
  RATE_LIMIT_MAX: z.coerce.number().default(100),
  
  SMTP_HOST: z.string().min(1, 'SMTP host is required'),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().min(1, 'SMTP user is required'),
  SMTP_PASS: z.string().min(1, 'SMTP password is required'),
  SMTP_FROM_EMAIL: z.string().email(),
  SMTP_FROM_NAME: z.string().default('HushLush Hospitality'),
  
  CLOUDINARY_CLOUD_NAME: z.string().min(1, 'Cloudinary Cloud Name is required'),
  CLOUDINARY_API_KEY: z.string().min(1, 'Cloudinary API Key is required'),
  CLOUDINARY_API_SECRET: z.string().min(1, 'Cloudinary API Secret is required'),
  
  STRIPE_API_SECRET: z.string().min(1, 'Stripe Secret Key is required'),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, 'Stripe Webhook Secret is required'),
  
  REDIS_HOST: z.string().default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional().nullable().default(''),
});

let validatedEnv = {};

try {
  validatedEnv = envSchema.parse(process.env);
} catch (error) {
  logger.error('❌ Environment configuration validation failed:');
  if (error instanceof z.ZodError) {
    error.errors.forEach((err) => {
      logger.error(`   - [${err.path.join('.')}] : ${err.message}`);
    });
  } else {
    logger.error(error.message);
  }
  process.exit(1);
}

const config = {
  port: validatedEnv.PORT,
  env: validatedEnv.NODE_ENV,
  apiVersion: validatedEnv.API_VERSION,
  clientUrl: validatedEnv.CLIENT_URL,
  db: {
    uri: validatedEnv.MONGODB_URI,
  },
  jwt: {
    accessSecret: validatedEnv.JWT_ACCESS_SECRET,
    accessExpiry: validatedEnv.JWT_ACCESS_EXPIRY,
    refreshSecret: validatedEnv.JWT_REFRESH_SECRET,
    refreshExpiry: validatedEnv.JWT_REFRESH_EXPIRY,
  },
  rateLimit: {
    windowMs: validatedEnv.RATE_LIMIT_WINDOW_MS,
    max: validatedEnv.RATE_LIMIT_MAX,
  },
  mail: {
    host: validatedEnv.SMTP_HOST,
    port: validatedEnv.SMTP_PORT,
    user: validatedEnv.SMTP_USER,
    pass: validatedEnv.SMTP_PASS,
    fromEmail: validatedEnv.SMTP_FROM_EMAIL,
    fromName: validatedEnv.SMTP_FROM_NAME,
  },
  cloudinary: {
    cloudName: validatedEnv.CLOUDINARY_CLOUD_NAME,
    apiKey: validatedEnv.CLOUDINARY_API_KEY,
    apiSecret: validatedEnv.CLOUDINARY_API_SECRET,
  },
  stripe: {
    secretKey: validatedEnv.STRIPE_API_SECRET,
    webhookSecret: validatedEnv.STRIPE_WEBHOOK_SECRET,
  },
  redis: {
    host: validatedEnv.REDIS_HOST,
    port: validatedEnv.REDIS_PORT,
    password: validatedEnv.REDIS_PASSWORD,
  },
};

export default config;
