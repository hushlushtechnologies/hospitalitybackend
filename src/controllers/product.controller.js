import productService from '../services/product.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { uploadToCloudinary } from '../utils/fileUpload.service.js';
import ApiError from '../utils/ApiError.js';
import Vendor from '../models/vendor.model.js';

class ProductController {
  create = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    // Fetch corresponding vendor profile matching User ID
    const vendor = await Vendor.findOne({ userId, status: 'approved' });
    if (!vendor) {
      throw new ApiError(403, 'Only approved and active vendors can create product listings.');
    }

    const { name, description, price, compareAtPrice, sku, inventoryCount, lowStockThreshold, categoryId, variants, seo } = req.body;

    if (!req.files || req.files.length === 0) {
      throw new ApiError(400, 'At least one product image is required.');
    }

    // Upload files to Cloudinary asynchronously in parallel
    const uploadPromises = req.files.map((file) => uploadToCloudinary(file.path, 'hushlush/products'));
    const uploadResults = await Promise.all(uploadPromises);
    const images = uploadResults.map((result) => result.secure_url).filter(Boolean);

    if (images.length === 0) {
      throw new ApiError(500, 'Failed to process images upload. Please try again.');
    }

    // Parse JSON configurations from parameters safely
    let parsedVariants = variants;
    if (typeof variants === 'string') parsedVariants = JSON.parse(variants);
    
    let parsedSeo = seo;
    if (typeof seo === 'string') parsedSeo = JSON.parse(seo);

    const product = await productService.createProduct(vendor._id, {
      name,
      description,
      price: Number(price),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
      sku,
      inventoryCount: Number(inventoryCount),
      lowStockThreshold: lowStockThreshold ? Number(lowStockThreshold) : undefined,
      categoryId,
      images,
      variants: parsedVariants,
      seo: parsedSeo,
    });

    res.status(201).json(
      new ApiResponse(201, product, 'Product listing created successfully. Pending admin approval.')
    );
  });

  update = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const { productId } = req.params;

    const vendor = await Vendor.findOne({ userId, status: 'approved' });
    if (!vendor) {
      throw new ApiError(403, 'Unauthorized actions on catalog modifications.');
    }

    const updateFields = { ...req.body };
    // Prevent updating protected fields directly in the update route
    delete updateFields.vendorId;
    delete updateFields.status;

    // Handle files if new images are uploaded
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) => uploadToCloudinary(file.path, 'hushlush/products'));
      const uploadResults = await Promise.all(uploadPromises);
      updateFields.images = uploadResults.map((result) => result.secure_url).filter(Boolean);
    }

    const product = await productService.updateProduct(productId, vendor._id, updateFields);

    res.status(200).json(
      new ApiResponse(200, product, 'Product updated successfully. Status reset to pending approval for security auditing.')
    );
  });

  review = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const { status, rejectionReason } = req.body;

    const product = await productService.reviewProductCatalog(productId, { status, rejectionReason });

    res.status(200).json(
      new ApiResponse(200, product, `Product status audited successfully as '${status}'.`)
    );
  });

  list = asyncHandler(async (req, res) => {
    const { search, category, minPrice, maxPrice, sortBy, page, limit, vendorId } = req.query;

    const result = await productService.queryProducts({
      search,
      categorySlug: category,
      minPrice,
      maxPrice,
      vendorId,
      sortBy,
      page,
      limit,
    });

    res.status(200).json(
      new ApiResponse(200, result.products, 'Products retrieved successfully.', result.meta)
    );
  });

  getBySlug = asyncHandler(async (req, res) => {
    const { slug } = req.params;
    const product = await productService.getProductBySlug(slug);

    res.status(200).json(
      new ApiResponse(200, product, 'Product catalog item retrieved successfully.')
    );
  });
}

export default new ProductController();
