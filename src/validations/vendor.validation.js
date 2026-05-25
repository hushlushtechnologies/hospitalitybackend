import { z } from 'zod';

export const onboardVendorSchema = z.object({
  body: z.object({
    companyName: z.string().min(3, 'Company name must be at least 3 characters long').max(100),
    taxId: z.string().min(5, 'Tax Identification number is required'),
    shopDescription: z.string().max(500).optional(),
    bankDetails: z.object({
      accountHolderName: z.string().min(2, 'Bank account holder name is required'),
      accountNumber: z.string().min(5, 'Account number is required'),
      bankName: z.string().min(2, 'Bank name is required'),
      routingNumber: z.string().min(2, 'Routing number is required'),
    }).optional(),
  }),
});
