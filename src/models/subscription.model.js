import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subscription plan name is required'],
      unique: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: [0, 'Price must be positive'],
    },
    durationInDays: {
      type: Number,
      required: true,
      min: [1, 'Duration must be at least 1 day'],
    },
    productLimit: {
      type: Number,
      required: true, // e.g. platinum could offer unlimited (set high) or 1000 items
    },
    features: {
      type: [String],
      default: [],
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

const Subscription = mongoose.model('Subscription', subscriptionSchema);
export default Subscription;
