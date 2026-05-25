import app from './app.js';
import config from './config/index.js';
import { connectDB, closeDB } from './config/db.js';
import logger from './config/logger.js';

let server;

// Establish database connection and boot Express application
const startServer = async () => {
  await connectDB();

  server = app.listen(config.port, () => {
    logger.info(`🚀 HushLush Server running in [${config.env}] mode on port ${config.port}`);
  });
};

startServer();

// Intercept unhandled exception errors globally to prevent dirty state crashes
const gracefulShutdown = async (reason) => {
  logger.warn(`🟡 Shutting down server gracefully due to: ${reason}`);
  
  if (server) {
    server.close(async () => {
      logger.info('🟢 Express server stopped listening');
      await closeDB();
      process.exit(0);
    });
  } else {
    await closeDB();
    process.exit(0);
  }
};

process.on('uncaughtException', (error) => {
  logger.error(`🚨 Uncaught Exception occurred: ${error.message}`, error);
  gracefulShutdown('Uncaught Exception');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('🚨 Unhandled Rejection occurred at promise:', promise);
  gracefulShutdown('Unhandled Rejection');
});

// Capture SIGTERM and SIGINT termination signals
process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM signal received');
});

process.on('SIGINT', () => {
  gracefulShutdown('SIGINT signal received');
});
