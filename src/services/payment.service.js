import Stripe from 'stripe';
import config from '../config/index.js';
import Order from '../models/order.model.js';
import Payment from '../models/payment.model.js';
import Notification from '../models/notification.model.js';
import ApiError from '../utils/ApiError.js';
import logger from '../config/logger.js';

// Instantiate Stripe client
const stripe = new Stripe(config.stripe.secretKey);

class PaymentService {
  /**
   * Generates a dynamic Stripe checkout session URL for an order transaction.
   */
  async createStripeCheckoutSession(orderId) {
    const order = await Order.findById(orderId).populate('items.productId', 'name slug');
    if (!order) {
      throw new ApiError(404, 'Order not found.');
    }

    if (order.status !== 'pending') {
      throw new ApiError(400, 'Checkout session can only be created for pending orders.');
    }

    // Build line items for Stripe Checkout
    const lineItems = order.items.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.productId.name,
          metadata: {
            productId: item.productId._id.toString(),
            vendorId: item.vendorId.toString(),
          },
        },
        unit_amount: Math.round(item.price * 100), // Stripe expects amounts in cents
      },
      quantity: item.quantity,
    }));

    // If discount was applied, inject a negative price/adjustment element or adjust totals
    if (order.discountAmount > 0) {
      lineItems.push({
        price_data: {
          currency: 'usd',
          product_data: {
            name: `Promo Coupon Discount: ${order.couponCode}`,
          },
          unit_amount: -Math.round(order.discountAmount * 100),
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: lineItems,
      client_reference_id: order._id.toString(),
      success_url: `${config.clientUrl}/checkout/success?orderId=${order._id}`,
      cancel_url: `${config.clientUrl}/checkout/cancel?orderId=${order._id}`,
      metadata: {
        orderId: order._id.toString(),
        customerId: order.customerId.toString(),
      },
    });

    return session;
  }

  /**
   * Securely processes standard webhook success capturing.
   */
  async handleStripeWebhook(rawBody, signatureHeader) {
    let event;

    try {
      // Validate signature authenticity using raw request payload body
      event = stripe.webhooks.constructEvent(
        rawBody,
        signatureHeader,
        config.stripe.webhookSecret
      );
    } catch (err) {
      logger.error(`⚠️ Webhook signature validation failed: ${err.message}`);
      throw new ApiError(400, `Webhook Error: ${err.message}`);
    }

    // Execute standard events
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const orderId = session.metadata.orderId;
      const gatewayTransactionId = session.payment_intent;

      logger.info(`💰 Stripe Payment captured successfully for Order ${orderId}`);

      const order = await Order.findById(orderId);
      if (!order) {
        logger.error(`❌ Order ${orderId} matching completed checkout session not found.`);
        return;
      }

      // Check if order has already been updated to prevent duplication
      if (order.status === 'processing' || order.status === 'completed') {
        return;
      }

      // Create Payment database log
      const payment = await Payment.create({
        orderId: order._id,
        gateway: 'stripe',
        gatewayTransactionId,
        amount: session.amount_total / 100, // Cents to currency format
        currency: session.currency.toUpperCase(),
        status: 'succeeded',
        rawResponse: session,
      });

      // Update Order references and state
      order.paymentId = payment._id;
      order.status = 'processing';
      await order.save();

      // Trigger dashboard user notification alerts
      await Notification.create({
        userId: order.customerId,
        title: 'Payment Received',
        message: `Your payment of $${payment.amount} was captured successfully. Order ${order._id} is being processed.`,
        type: 'payment_status',
      });

      // Notify vendor partners
      const vendorIds = [...new Set(order.items.map((item) => item.vendorId.toString()))];
      for (const vendorId of vendorIds) {
        await Notification.create({
          userId: vendorId, // Maps notifications to the vendor's user account
          title: 'New Customer Order placed',
          message: `A new customer order ${order._id} was captured and is ready for dispatch.`,
          type: 'order_status',
        });
      }
    }

    return { received: true };
  }
}

export default new PaymentService();
