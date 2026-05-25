import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Banner title is required'],
      trim: true,
    },
    imageUrl: {
      type: String,
      required: [true, 'Banner image URL is required'],
    },
    linkUrl: {
      type: String,
      default: '',
    },
    position: {
      type: String,
      enum: ['hero', 'sidebar', 'middle-promo', 'bottom-full'],
      default: 'hero',
      index: true,
    },
    priority: {
      type: Number,
      default: 0,
      index: true, // Used to sort banners by order of display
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

const Banner = mongoose.model('Banner', bannerSchema);
export default Banner;
