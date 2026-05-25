import mongoose from 'mongoose';
import config from './index.js';
import logger from './logger.js';

export const connectDB = async () => {
  try {
    const connOptions = {
      autoIndex: true, // Auto-build indexes in development; might disable in high-volume production databases
      maxPoolSize: 10, // Maintain up to 10 socket connections
      serverSelectionTimeoutMS: 5000, // Timeout after 5s
      socketTimeoutMS: 45000, // Close sockets after 45s
    };

    mongoose.connection.on('connected', () => {
      logger.info('🟢 MongoDB connection established successfully');
    });

    mongoose.connection.on('error', (err) => {
      logger.error(`🔴 MongoDB connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('🟡 MongoDB disconnected');
    });

    await mongoose.connect(config.db.uri, connOptions);
  } catch (error) {
    logger.error(`❌ Could not connect to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

export const closeDB = async () => {
  try {
    await mongoose.connection.close();
    logger.info('🟢 MongoDB connection closed gracefully');
  } catch (error) {
    logger.error(`❌ Error closing MongoDB connection: ${error.message}`);
  }
};
