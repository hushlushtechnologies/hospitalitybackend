import mongoose from 'mongoose';
import slugify from 'slugify';

const productSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxLength: [150, 'Product name cannot exceed 150 characters'],
    },
    slug: {
      type: String,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      maxLength: [2000, 'Description cannot exceed 2000 characters'],
    },
    images: {
      type: [String],
      required: [true, 'Product must have at least one image'],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'A product must have at least one image',
      },
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price must be positive'],
    },
    compareAtPrice: {
      type: Number,
      min: [0, 'Compare price must be positive'],
    },
    sku: {
      type: String,
      required: [true, 'SKU number is required'],
      unique: true,
      trim: true,
      index: true,
    },
    inventoryCount: {
      type: Number,
      required: [true, 'Inventory inventoryCount is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
    },
    status: {
      type: String,
      enum: ['draft', 'pending_approval', 'approved', 'rejected'],
      default: 'pending_approval',
      index: true,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    variants: [
      {
        name: { type: String, required: true }, // e.g. "Size", "Color"
        options: { type: [String], required: true }, // e.g. ["King", "Queen"], ["White", "Beige"]
      },
    ],
    ratingsAverage: {
      type: Number,
      default: 0,
      min: [0, 'Rating must be at least 0'],
      max: [5, 'Rating must be at most 5'],
      set: (val) => Math.round(val * 10) / 10,
    },
    ratingsQuantity: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    seo: {
      title: { type: String, trim: true },
      description: { type: String, trim: true },
      keywords: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
  }
);

// Create compound compound/text indexes for fast search filters
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ categoryId: 1, price: 1, ratingsAverage: -1 });

// Slugify before validate hook
productSchema.pre('validate', function (next) {
  if (this.name && !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true }) + '-' + Date.now();
  }
  next();
});

const Product = mongoose.model('Product', productSchema);
export default Product;
