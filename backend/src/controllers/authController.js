const { z } = require('zod');
const authService = require('../services/authService');
const validate = require('../middleware/validate');

// Zod schemas for request validation
const loginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required')
});

const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  first_name: z.string().min(1, 'First name is required').max(100),
  last_name: z.string().min(1, 'Last name is required').max(100),
  role: z.enum(['admin', 'manager', 'member', 'viewer'], { errorMap: () => ({ message: 'Invalid role' }) })
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required')
});

const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, 'Old password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long')
});

class AuthController {
  register = [
    validate(registerSchema),
    async (req, res, next) => {
      try {
        const ipAddress = req.ip;
        const result = await authService.register(req.body, ipAddress);
        
        res.status(201).json({
          success: true,
          data: result
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  login = [
    validate(loginSchema),
    async (req, res, next) => {
      try {
        const { email, password } = req.body;
        const ipAddress = req.ip;
        
        const result = await authService.login(email, password, ipAddress);
        
        res.status(200).json({
          success: true,
          data: result
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  logout = async (req, res, next) => {
    try {
      const { userId } = req.user;
      const ipAddress = req.ip;
      
      await authService.logout(userId, ipAddress);
      
      res.status(200).json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (err) {
      next(err);
    }
  };

  refresh = [
    validate(refreshSchema),
    async (req, res, next) => {
      try {
        const { refreshToken } = req.body;
        const result = await authService.refresh(refreshToken);
        
        res.status(200).json({
          success: true,
          data: result
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  changePassword = [
    validate(changePasswordSchema),
    async (req, res, next) => {
      try {
        const { userId } = req.user;
        const { oldPassword, newPassword } = req.body;
        const ipAddress = req.ip;
        
        await authService.changePassword(userId, oldPassword, newPassword, ipAddress);
        
        res.status(200).json({
          success: true,
          message: 'Password changed successfully'
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  me = async (req, res, next) => {
    try {
      const { userId } = req.user;
      const user = await authService.getMe(userId);
      
      res.status(200).json({
        success: true,
        data: user
      });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = new AuthController();
