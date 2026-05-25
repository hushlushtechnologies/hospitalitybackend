import orderService from '../services/order.service.js';
import paymentService from '../services/payment.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import Vendor from '../models/vendor.model.js';
import ApiError from '../utils/ApiError.js';

class OrderController {
  checkout = asyncHandler(async (req, res) => {
    const customerId = req.user._id;
    const { items, shippingAddress, couponCode } = req.body;

    // Create order records and locks stock sizes
    const order = await orderService.checkoutAndCreateOrder(customerId, {
      items,
      shippingAddress,
      couponCode,
    });

    // Automatically generate corresponding payment checkout session (Stripe URL)
    const session = await paymentService.createStripeCheckoutSession(order._id);

    res.status(201).json(
      new ApiResponse(
        201,
        { order, paymentUrl: session.url },
        'Checkout initialized successfully. Proceed to payment page.'
      )
    );
  });

  getCustomerOrders = asyncHandler(async (req, res) => {
    const customerId = req.user._id;
    const orders = await orderService.getCustomerOrders(customerId);

    res.status(200).json(
      new ApiResponse(200, orders, 'Customer purchase history retrieved.')
    );
  });

  getVendorOrders = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    // Fetch corresponding vendor profile matching User ID
    const vendor = await Vendor.findOne({ userId });
    if (!vendor) {
      throw new ApiError(403, 'Unauthorized actions on order retrievals.');
    }

    const orders = await orderService.getVendorOrders(vendor._id);

    res.status(200).json(
      new ApiResponse(200, orders, 'Vendor fulfillment orders retrieved.')
    );
  });
}

export default new OrderController();
