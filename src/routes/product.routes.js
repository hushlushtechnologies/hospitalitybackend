import express from 'express';
import productController from '../controllers/product.controller.js';
import { isAuthenticated } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import upload from '../middlewares/upload.middleware.js';
import { createProductSchema } from '../validations/product.validation.js';

const router = express.Router();

// Catalog query routes (Public endpoints)
router.get('/', productController.list);
router.get('/:slug', productController.getBySlug);

// Product creation (Restricted to Vendors only)
router.post(
  '/',
  isAuthenticated,
  authorizeRoles('vendor'),
  upload.array('images', 5), // Accepts up to 5 multi-images
  validate(createProductSchema),
  productController.create
);

// Product updating (Restricted to Vendors only)
router.patch(
  '/:productId',
  isAuthenticated,
  authorizeRoles('vendor'),
  upload.array('images', 5),
  productController.update
);

// Admin review / catalog approval (Restricted to Super Admin role only)
router.post(
  '/:productId/review',
  isAuthenticated,
  authorizeRoles('admin'),
  productController.review
);

export default router;
