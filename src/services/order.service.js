import mongoose from 'mongoose';
import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import Coupon from '../models/coupon.model.js';
import ApiError from '../utils/ApiError.js';

class OrderService {
  /**
   * Evaluates cart details, locks stock items, applies coupon discounts, and creates the order records.
   */
  async checkoutAndCreateOrder(customerId, { items, shippingAddress, couponCode }) {
    if (!items || items.length === 0) {
      throw new ApiError(400, 'Checkout cart must contain at least one item.');
    }

    // Begin standard database transaction session for atomic safety operations
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      let totalAmount = 0;
      const orderItems = [];

      // 1. Validate stocks and compute item subtotals
      for (const item of items) {
        const product = await Product.findById(item.productId).session(session);
        if (!product) {
          throw new ApiError(404, `Product ID ${item.productId} not found.`);
        }

        if (product.status !== 'approved') {
          throw new ApiError(400, `Product "${product.name}" is not available for purchase.`);
        }

        if (product.inventoryCount < item.quantity) {
          throw new ApiError(
            400,
            `Insufficient stock for "${product.name}". Available: ${product.inventoryCount}, Requested: ${item.quantity}`
          );
        }

        // Deduct inventory atomically within the transaction
        product.inventoryCount -= item.quantity;
        await product.save({ session });

        const itemSubtotal = product.price * item.quantity;
        totalAmount += itemSubtotal;

        orderItems.push({
          productId: product._id,
          vendorId: product.vendorId,
          quantity: item.quantity,
          price: product.price, // capture static price at point of sale
          status: 'processing',
        });
      }

      // 2. Process Coupon discount calculations
      let discountAmount = 0;
      if (couponCode) {
        const coupon = await Coupon.findOne({ code: couponCode, isActive: true }).session(session);
        if (!coupon || !coupon.isValid(totalAmount)) {
          throw new ApiError(400, 'Invalid or expired coupon code.');
        }

        if (coupon.discountType === 'percentage') {
          discountAmount = (totalAmount * coupon.discountValue) / 100;
          if (coupon.maxDiscountAmount) {
            discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
          }
        } else if (coupon.discountType === 'fixed') {
          discountAmount = Math.min(coupon.discountValue, totalAmount);
        }

        totalAmount -= discountAmount;

        // Increment coupon usage
        coupon.usedCount += 1;
        await coupon.save({ session });
      }

      // 3. Create Master Order in DB in 'pending' payment status
      const order = await Order.create(
        [
          {
            customerId,
            items: orderItems,
            shippingAddress,
            totalAmount,
            couponCode: couponCode || '',
            discountAmount,
            status: 'pending',
          },
        ],
        { session }
      );

      // Commit Mongoose transaction session successfully
      await session.commitTransaction();
      session.endSession();

      return order[0];
    } catch (error) {
      // Abort all changes if database actions failed midway
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  }

  /**
   * Handles cancellation and inventory unlock releases on failed checkout orders.
   */
  async cancelOrder(orderId, cancellationReason = 'Payment failed or expired') {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const order = await Order.findById(orderId).session(session);
      if (!order) {
        throw new ApiError(404, 'Order not found.');
      }

      if (order.status === 'cancelled') {
        throw new ApiError(400, 'Order is already cancelled.');
      }

      // Restore inventories for each item
      for (const item of order.items) {
        await Product.findByIdAndUpdate(
          item.productId,
          { $inc: { inventoryCount: item.quantity } },
          { session }
        );
      }

      order.status = 'cancelled';
      await order.save({ session });

      await session.commitTransaction();
      session.endSession();

      return order;
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  }

  /**
   * Retrieves full orders list for Customer accounts.
   */
  async getCustomerOrders(customerId) {
    return await Order.find({ customerId })
      .populate('items.productId', 'name slug images')
      .sort({ createdAt: -1 });
  }

  /**
   * Retrieves orders list containing products managed by specific Vendor IDs.
   */
  async getVendorOrders(vendorId) {
    // Return orders containing products matching this vendorId
    return await Order.find({ 'items.vendorId': vendorId })
      .populate('items.productId', 'name slug images')
      .populate('customerId', 'name email')
      .sort({ createdAt: -1 });
  }
}

export default new OrderService();
