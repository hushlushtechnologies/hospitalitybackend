import Product from '../models/product.model.js';
import Category from '../models/category.model.js';
import ApiError from '../utils/ApiError.js';

class ProductService {
  /**
   * Adds a new product catalog listing. Initializes status as 'pending_approval'.
   */
  async createProduct(vendorId, productData) {
    // Check if category exists
    const category = await Category.findById(productData.categoryId);
    if (!category) {
      throw new ApiError(404, 'The selected product category does not exist.');
    }

    const product = await Product.create({
      ...productData,
      vendorId,
      status: 'pending_approval',
    });

    return product;
  }

  /**
   * Updates product parameters. Updates will reset status back to 'pending_approval' for audit safety.
   */
  async updateProduct(productId, vendorId, updateData) {
    const product = await Product.findOne({ _id: productId, vendorId });
    if (!product) {
      throw new ApiError(404, 'Product not found or you are not authorized to edit this listing.');
    }

    // Set updated values
    Object.keys(updateData).forEach((key) => {
      product[key] = updateData[key];
    });

    // Reset status back to pending approval to prevent sneaky self-approvals of banned objects
    product.status = 'pending_approval';
    await product.save();

    return product;
  }

  /**
   * Admin audit operation to approve/reject product catalogs.
   */
  async reviewProductCatalog(productId, { status, rejectionReason }) {
    if (!['approved', 'rejected'].includes(status)) {
      throw new ApiError(400, 'Invalid audit review status. Must be approved or rejected.');
    }

    const product = await Product.findById(productId);
    if (!product) {
      throw new ApiError(404, 'Product catalog item not found.');
    }

    product.status = status;
    if (status === 'rejected') {
      if (!rejectionReason) {
        throw new ApiError(400, 'Rejection reason is required for rejection actions.');
      }
      product.rejectionReason = rejectionReason;
    } else {
      product.rejectionReason = undefined; // clear old messages
    }

    await product.save();
    return product;
  }

  /**
   * Advanced search, dynamic pagination, and compound catalog filtering.
   */
  async queryProducts({
    search,
    categorySlug,
    minPrice,
    maxPrice,
    vendorId,
    status = 'approved',
    sortBy = 'newest',
    page = 1,
    limit = 20,
  }) {
    const query = {};

    // Only approved products are publicly searchable (unless explicitly requested otherwise e.g. for vendor panels)
    query.status = status;

    if (vendorId) {
      query.vendorId = vendorId;
    }

    // Text search using text indexes
    if (search) {
      query.$text = { $search: search };
    }

    // Category filter using Category slug
    if (categorySlug) {
      const category = await Category.findOne({ slug: categorySlug });
      if (category) {
        // Match parent category or children categories
        const subCategories = await Category.find({ parentCategoryId: category._id });
        const categoryIds = [category._id, ...subCategories.map((c) => c._id)];
        query.categoryId = { $in: categoryIds };
      }
    }

    // Price range filters
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined) query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) query.price.$lte = Number(maxPrice);
    }

    // Sorting strategies
    let sortOptions = {};
    if (sortBy === 'price-asc') {
      sortOptions.price = 1;
    } else if (sortBy === 'price-desc') {
      sortOptions.price = -1;
    } else if (sortBy === 'rating') {
      sortOptions.ratingsAverage = -1;
    } else if (sortBy === 'newest') {
      sortOptions.createdAt = -1;
    } else {
      sortOptions.createdAt = -1; // Default
    }

    // Query pagination calculations
    const skip = (Number(page) - 1) * Number(limit);
    const totalItems = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalItems / Number(limit));

    const products = await Product.find(query)
      .populate('vendorId', 'companyName')
      .populate('categoryId', 'name slug')
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit));

    return {
      products,
      meta: {
        currentPage: Number(page),
        totalPages,
        totalItems,
        limit: Number(limit),
      },
    };
  }

  /**
   * Retrieves single product by slug, including full populated references.
   */
  async getProductBySlug(slug) {
    const product = await Product.findOne({ slug, status: 'approved' })
      .populate('vendorId', 'companyName logoUrl shopDescription')
      .populate('categoryId', 'name slug');
    
    if (!product) {
      throw new ApiError(404, 'Product not found.');
    }
    return product;
  }
}

export default new ProductService();
