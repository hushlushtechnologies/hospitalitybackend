import { z } from 'zod';

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Product name must be at least 3 characters long').max(150),
    description: z.string().min(10, 'Product description must be at least 10 characters long').max(2000),
    price: z.coerce.number().positive('Price must be greater than zero'),
    compareAtPrice: z.coerce.number().positive('Price must be positive').optional(),
    sku: z.string().min(3, 'SKU is required'),
    inventoryCount: z.coerce.number().nonnegative('Stock cannot be negative'),
    lowStockThreshold: z.coerce.number().positive().optional(),
    categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID format'),
    variants: z.array(
      z.object({
        name: z.string().min(1, 'Variant attribute name is required'),
        options: z.array(z.string().min(1, 'Variant option is required')),
      })
    ).optional(),
    seo: z.object({
      title: z.string().optional(),
      description: z.string().optional(),
      keywords: z.array(z.string()).optional(),
    }).optional(),
  }),
});
