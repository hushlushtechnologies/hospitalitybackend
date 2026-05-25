import bcrypt from 'bcryptjs';
import User from '../models/user.model.js';
import ApiError from '../utils/ApiError.js';
import { sendEmail } from '../utils/mail.service.js';

class AuthService {
  /**
   * Registers a new User account, generates an OTP, and sends a verification email.
   */
  async registerUser({ name, email, password, role = 'customer' }) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ApiError(400, 'An account with this email address already exists.');
    }

    // Generate a secure 6-digit verification code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Hash the OTP before storing it for maximum security
    const salt = await bcrypt.genSalt(10);
    const hashedOtp = await bcrypt.hash(otp, salt);

    const user = await User.create({
      name,
      email,
      password,
      role,
      otp: hashedOtp,
      otpExpiry,
    });

    // Send verification email asynchronously
    sendEmail({
      to: email,
      subject: 'Verify Your HushLush Hospitality Account',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
          <h2 style="color: #1a1a1a;">Welcome to HushLush Hospitality!</h2>
          <p>Thank you for registering. Please verify your email using the following 6-digit one-time password (OTP):</p>
          <div style="background: #f4f4f5; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #000; margin: 20px 0;">
            ${otp}
          </div>
          <p style="font-size: 12px; color: #666;">This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
        </div>
      `,
    });

    // Strip password and OTP tokens from returned payload
    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.otp;
    delete userResponse.otpExpiry;

    return userResponse;
  }

  /**
   * Validates the 6-digit OTP code to activate the user's account.
   */
  async verifyEmail({ email, otp }) {
    const user = await User.findOne({ email }).select('+otp +otpExpiry');
    if (!user) {
      throw new ApiError(404, 'User account not found.');
    }

    if (user.isEmailVerified) {
      throw new ApiError(400, 'This account is already verified.');
    }

    if (!user.otp || !user.otpExpiry || user.otpExpiry < new Date()) {
      throw new ApiError(400, 'Verification code has expired or is invalid. Please request a new one.');
    }

    // Verify OTP payload matches stored hash
    const isMatched = await bcrypt.compare(otp, user.otp);
    if (!isMatched) {
      throw new ApiError(400, 'Invalid verification code. Please check and try again.');
    }

    // Clear OTP fields and set verified status
    user.isEmailVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    return { message: 'Your email has been verified successfully. You can now log in.' };
  }

  /**
   * authenticates credentials and issues token pairs.
   */
  async loginUser({ email, password }) {
    const user = await User.findOne({ email }).select('+password +isEmailVerified');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password credentials.');
    }

    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      throw new ApiError(401, 'Invalid email or password credentials.');
    }

    if (!user.isEmailVerified) {
      throw new ApiError(403, 'Your email has not been verified. Please verify your email first.');
    }

    // Generate JWT access and refresh tokens
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    // Store hashed refresh token in database for security rotations
    const salt = await bcrypt.genSalt(10);
    user.refreshToken = await bcrypt.hash(refreshToken, salt);
    await user.save();

    const userData = user.toObject();
    delete userData.password;
    delete userData.refreshToken;

    return { user: userData, accessToken, refreshToken };
  }

  /**
   * Executes Token Rotation to issue new access and refresh tokens.
   */
  async refreshSession({ incomingRefreshToken }) {
    if (!incomingRefreshToken) {
      throw new ApiError(401, 'Session refresh token is missing.');
    }

    try {
      // Decode the refresh token
      const decoded = jwt.verify(incomingRefreshToken, process.env.JWT_REFRESH_SECRET);
      const user = await User.findById(decoded.id).select('+refreshToken');

      if (!user || !user.refreshToken) {
        throw new ApiError(401, 'Invalid or expired session token.');
      }

      // Check if incoming refresh token matches the database hash
      const isMatched = await bcrypt.compare(incomingRefreshToken, user.refreshToken);
      if (!isMatched) {
        // Hijack Warning: If client holds valid token structure but matches no DB record,
        // it means this token was already rotated/reused. Force immediate logout.
        user.refreshToken = undefined;
        await user.save();
        throw new ApiError(403, 'Session hijacking detected. All sessions invalidated. Please sign in again.');
      }

      // Generate a new set of tokens
      const newAccessToken = user.generateAccessToken();
      const newRefreshToken = user.generateRefreshToken();

      // Save new rotated refresh token hash in DB
      const salt = await bcrypt.genSalt(10);
      user.refreshToken = await bcrypt.hash(newRefreshToken, salt);
      await user.save();

      return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    } catch (error) {
      throw new ApiError(401, 'Session has expired. Please sign in again.');
    }
  }

  /**
   * Invalidates active session.
   */
  async logoutUser(userId) {
    await User.findByIdAndUpdate(userId, { $unset: { refreshToken: 1 } });
    return { message: 'Signed out successfully.' };
  }
}

export default new AuthService();
