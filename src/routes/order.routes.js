import express from 'express';
import orderController from '../controllers/order.controller.js';
import { isAuthenticated } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';

const router = express.Router();

// Checkout operations (Protected to Customers only)
router.post('/checkout', isAuthenticated, authorizeRoles('customer'), orderController.checkout);

// Purchase history logs (Protected to Customers only)
router.get('/customer', isAuthenticated, authorizeRoles('customer'), orderController.getCustomerOrders);

// Vendor fulfillment queue queries (Restricted to active Vendors only)
router.get('/vendor', isAuthenticated, authorizeRoles('vendor'), orderController.getVendorOrders);

export default router;
