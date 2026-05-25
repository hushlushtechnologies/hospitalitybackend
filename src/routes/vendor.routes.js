import express from 'express';
import vendorController from '../controllers/vendor.controller.js';
import { isAuthenticated } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import upload from '../middlewares/upload.middleware.js';
import { onboardVendorSchema } from '../validations/vendor.validation.js';

const router = express.Router();

// Onboard vendor shop (Authenticated user role upgraded to vendor)
router.post(
  '/onboard',
  isAuthenticated,
  upload.single('businessDoc'), // Handles form multipart file under 'businessDoc' field key
  validate(onboardVendorSchema),
  vendorController.onboard
);

// Admin review auditer (Protected to Super Admin role only)
router.post(
  '/:vendorId/review',
  isAuthenticated,
  authorizeRoles('admin'),
  vendorController.review
);

// Fetch vendor shop details
router.get('/:vendorId', vendorController.getProfile);

export default router;
