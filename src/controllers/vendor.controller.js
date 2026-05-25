import vendorService from '../services/vendor.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { uploadToCloudinary } from '../utils/fileUpload.service.js';
import ApiError from '../utils/ApiError.js';

class VendorController {
  onboard = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const { companyName, taxId, shopDescription, bankDetails } = req.body;

    if (!req.file) {
      throw new ApiError(400, 'Business registration documentation file (PDF/JPEG/PNG) is required.');
    }

    // Upload files to Cloudinary bucket folder
    const uploadResult = await uploadToCloudinary(req.file.path, 'hushlush/documents');
    if (!uploadResult) {
      throw new ApiError(500, 'Failed to process document upload. Please try again.');
    }

    // Capture parsed bank details safely (supports json strings or objects)
    let parsedBankDetails = bankDetails;
    if (typeof bankDetails === 'string') {
      try {
        parsedBankDetails = JSON.parse(bankDetails);
      } catch (err) {
        throw new ApiError(400, 'Bank details format is invalid.');
      }
    }

    const vendor = await vendorService.onboardVendor(userId, {
      companyName,
      taxId,
      shopDescription,
      bankDetails: parsedBankDetails,
      businessDocUrl: uploadResult.secure_url,
    });

    res.status(201).json(
      new ApiResponse(201, vendor, 'Onboarding request submitted successfully. Shop profile is pending admin audit.')
    );
  });

  review = asyncHandler(async (req, res) => {
    const { vendorId } = req.params;
    const { status, rejectionReason } = req.body;

    const vendor = await vendorService.reviewVendorProfile(vendorId, { status, rejectionReason });

    res.status(200).json(
      new ApiResponse(200, vendor, `Vendor application has been audited as '${status}'.`)
    );
  });

  getProfile = asyncHandler(async (req, res) => {
    const { vendorId } = req.params;
    const vendor = await vendorService.getVendorProfile(vendorId);

    res.status(200).json(
      new ApiResponse(200, vendor, 'Vendor shop details fetched successfully.')
    );
  });
}

export default new VendorController();
