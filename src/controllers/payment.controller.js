import paymentService from '../services/payment.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

class PaymentController {
  stripeWebhook = asyncHandler(async (req, res) => {
    // Read the signature header
    const signature = req.headers['stripe-signature'];
    
    // Process webhook success payloads
    // req.rawBody is injected in app.js using custom body parser options
    const result = await paymentService.handleStripeWebhook(req.rawBody, signature);

    res.status(200).json(result);
  });
}

export default new PaymentController();
