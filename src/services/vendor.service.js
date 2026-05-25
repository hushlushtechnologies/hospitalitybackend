import Vendor from '../models/vendor.model.js';
import User from '../models/user.model.js';
import ApiError from '../utils/ApiError.js';
import { sendEmail } from '../utils/mail.service.js';

class VendorService {
  /**
   * Initializes a Vendor onboarding record. Sets status as 'pending' for Admin audit.
   */
  async onboardVendor(userId, onboardingData) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User account not found.');
    }

    // Prevent multiple shop profiles
    const existingVendor = await Vendor.findOne({ userId });
    if (existingVendor) {
      throw new ApiError(400, 'Your account is already onboarded or pending review as a vendor.');
    }

    const companyCheck = await Vendor.findOne({ companyName: onboardingData.companyName });
    if (companyCheck) {
      throw new ApiError(400, 'A company with this name is already registered.');
    }

    const taxCheck = await Vendor.findOne({ taxId: onboardingData.taxId });
    if (taxCheck) {
      throw new ApiError(400, 'A business with this Tax ID is already registered.');
    }

    const vendor = await Vendor.create({
      userId,
      companyName: onboardingData.companyName,
      taxId: onboardingData.taxId,
      businessDocUrl: onboardingData.businessDocUrl,
      shopDescription: onboardingData.shopDescription,
      bankDetails: onboardingData.bankDetails,
      status: 'pending',
    });

    // Proactively upgrade user role to vendor
    user.role = 'vendor';
    await user.save();

    return vendor;
  }

  /**
   * Admin audit operation to approve or reject a vendor profile.
   */
  async reviewVendorProfile(vendorId, { status, rejectionReason }) {
    if (!['approved', 'rejected'].includes(status)) {
      throw new ApiError(400, 'Invalid audit review status. Must be approved or rejected.');
    }

    const vendor = await Vendor.findById(vendorId).populate('userId', 'name email');
    if (!vendor) {
      throw new ApiError(404, 'Vendor profile not found.');
    }

    if (vendor.status !== 'pending') {
      throw new ApiError(400, 'This vendor profile has already been audited.');
    }

    vendor.status = status;
    if (status === 'rejected') {
      if (!rejectionReason) {
        throw new ApiError(400, 'Rejection reason is required for rejection actions.');
      }
      vendor.rejectionReason = rejectionReason;
    }
    
    await vendor.save();

    // Trigger notification email to Vendor User
    const emailSubject = status === 'approved' 
      ? 'Congratulations! Your HushLush Shop Has Been Approved' 
      : 'Update on Your HushLush Shop Application';

    const emailBody = status === 'approved'
      ? `<p>Hello ${vendor.userId.name},</p><p>Great news! Your vendor profile for <strong>${vendor.companyName}</strong> has been audited and approved by the Super Admin.</p><p>You can now log in to access your Vendor Dashboard and list your hospitality products!</p>`
      : `<p>Hello ${vendor.userId.name},</p><p>We regret to inform you that your shop application for <strong>${vendor.companyName}</strong> was rejected for the following reason:</p><p style="color: red; font-weight: bold;">${rejectionReason}</p><p>Please update your onboarding details and resubmit verification.</p>`;

    sendEmail({
      to: vendor.userId.email,
      subject: emailSubject,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
          <h2>HushLush Vendor Audit System</h2>
          ${emailBody}
        </div>
      `,
    });

    return vendor;
  }

  /**
   * Retrieves shop details by Vendor ID.
   */
  async getVendorProfile(vendorId) {
    const vendor = await Vendor.findById(vendorId).populate('userId', 'name email');
    if (!vendor) {
      throw new ApiError(404, 'Vendor profile not found.');
    }
    return vendor;
  }
}

export default new VendorService();
