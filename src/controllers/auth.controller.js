import authService from '../services/auth.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Controller to handle standard REST APIs for Auth processes.
 */
class AuthController {
  register = asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;
    const user = await authService.registerUser({ name, email, password, role });
    
    res.status(201).json(
      new ApiResponse(201, user, 'Registration successful. A verification OTP email has been sent.')
    );
  });

  verifyEmail = asyncHandler(async (req, res) => {
    const { email, otp } = req.body;
    const result = await authService.verifyEmail({ email, otp });
    
    res.status(200).json(
      new ApiResponse(200, null, result.message)
    );
  });

  login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const { user, accessToken, refreshToken } = await authService.loginUser({ email, password });

    // Store secure rotated refresh token in HTTP-only, secure, SameSite cookies
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days matching token expiry
    };

    res
      .status(200)
      .cookie('refreshToken', refreshToken, cookieOptions)
      .json(
        new ApiResponse(200, { user, accessToken }, 'Login successful. Session initialized.')
      );
  });

  refresh = asyncHandler(async (req, res) => {
    // Read token from secure cookies first, fallback to body parameter payload
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;
    
    const { accessToken, refreshToken } = await authService.refreshSession({
      incomingRefreshToken,
    });

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };

    res
      .status(200)
      .cookie('refreshToken', refreshToken, cookieOptions)
      .json(
        new ApiResponse(200, { accessToken }, 'Tokens refreshed successfully.')
      );
  });

  logout = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const result = await authService.logoutUser(userId);

    res
      .status(200)
      .clearCookie('refreshToken')
      .json(
        new ApiResponse(200, null, result.message)
      );
  });
}

export default new AuthController();
