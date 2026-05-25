import express from 'express';
import authRoutes from './auth.routes.js';
import vendorRoutes from './vendor.routes.js';
import productRoutes from './product.routes.js';
import orderRoutes from './order.routes.js';
import paymentRoutes from './payment.routes.js';

const router = express.Router();

// Register and namespace all routing systems under standard api segments
router.use('/auth', authRoutes);
router.use('/vendors', vendorRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);

export default router;
