import express from 'express';
import paymentController from '../controllers/payment.controller.js';

const router = express.Router();

// Public webhook route (Stripe calls this endpoint directly asynchronously)
// Crucial: Requires raw request buffers, processed inside app.js verify configurations
router.post('/webhook', paymentController.stripeWebhook);

export default router;
