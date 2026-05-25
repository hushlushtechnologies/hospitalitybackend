import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import config from '../config/index.js';
import logger from '../config/logger.js';

// Configure Cloudinary SDK
cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
});

/**
 * Uploads a local file (e.g. from Multer temporary storage) to Cloudinary.
 * Deletes the local temporary file after the upload succeeds or fails.
 * 
 * @param {string} localFilePath - Path of the file on local disk
 * @param {string} folder - Destination folder on Cloudinary
 * @returns {Promise<object>} Upload result metadata from Cloudinary
 */
export const uploadToCloudinary = async (localFilePath, folder = 'hushlush') => {
  try {
    if (!localFilePath) return null;

    // Upload file to Cloudinary with secure parameters
    const response = await cloudinary.uploader.upload(localFilePath, {
      folder: folder,
      resource_type: 'auto', // Detect PDF/images automatically
    });

    // Delete temporary file from local server
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }

    return response;
  } catch (error) {
    logger.error(`❌ Cloudinary upload error: ${error.message}`);
    // Clean up temporary local file
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }
    return null;
  }
};
