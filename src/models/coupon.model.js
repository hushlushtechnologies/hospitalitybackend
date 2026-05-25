import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: [0, 'Discount value must be positive'],
    },
    minOrderValue: {
      type: Number,
      default: 0,
    },
    maxDiscountAmount: {
      type: Number,
      default: null,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    usageLimit: {
      type: Number,
      default: null, // null means unlimited
    },
    usedCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual property to check validity
couponSchema.methods.isValid = function (orderAmount) {
  const now = new Date();
  const dateValid = now >= this.startDate && now <= this.endDate;
  const activeValid = this.isActive;
  const limitValid = this.usageLimit === null || this.usedCount < this.usageLimit;
  const minAmountValid = orderAmount >= this.minOrderValue;

  return dateValid && activeValid && limitValid && minAmountValid;
};

const Coupon = mongoose.model('Coupon', couponSchema);
export default Coupon;
