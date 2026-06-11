const { z } = require('zod');
const userService = require('../services/userService');
const auditService = require('../services/auditService');
const validate = require('../middleware/validate');

const inviteUserSchema = z.object({
  email: z.string().email('Invalid email address format'),
  first_name: z.string().min(1, 'First name is required').max(100),
  last_name: z.string().min(1, 'Last name is required').max(100),
  roleId: z.number().int().min(1).max(4, 'Role ID must be between 1 (Admin) and 4 (Viewer)')
});

const updateUserSchema = z.object({
  first_name: z.string().min(1).max(100).optional(),
  last_name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional()
});

const updateUserRolesSchema = z.object({
  roleId: z.number().int().min(1).max(4, 'Role ID must be between 1 and 4')
});

class UserController {
  getUsers = async (req, res, next) => {
    try {
      const users = await userService.getUsers(req.query);
      res.status(200).json({
        success: true,
        data: users
      });
    } catch (err) {
      next(err);
    }
  };

  inviteUser = [
    validate(inviteUserSchema),
    async (req, res, next) => {
      try {
        const { userId } = req.user;
        const ipAddress = req.ip;
        
        const user = await userService.inviteUser(userId, req.body, ipAddress);
        
        res.status(201).json({
          success: true,
          data: user
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  getUserById = async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      const user = await userService.getUserById(targetId);
      
      res.status(200).json({
        success: true,
        data: user
      });
    } catch (err) {
      next(err);
    }
  };

  updateUser = [
    validate(updateUserSchema),
    async (req, res, next) => {
      try {
        const targetId = Number(req.params.id);
        const { userId } = req.user;
        const ipAddress = req.ip;
        
        // Enforce user can only update their own profile unless admin/manager
        const isSelf = targetId === userId;
        const isAdminOrManager = req.user.roles.includes('admin') || req.user.roles.includes('manager');
        
        if (!isSelf && !isAdminOrManager) {
          return res.status(403).json({ success: false, error: 'FORBIDDEN', message: 'You can only update your own profile.' });
        }

        const user = await userService.updateUser(targetId, req.body, ipAddress);
        
        res.status(200).json({
          success: true,
          data: user
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  updateUserRoles = [
    validate(updateUserRolesSchema),
    async (req, res, next) => {
      try {
        const targetId = Number(req.params.id);
        const { userId } = req.user;
        const { roleId } = req.body;
        const ipAddress = req.ip;
        
        const user = await userService.updateUserRoles(userId, targetId, roleId, ipAddress);
        
        res.status(200).json({
          success: true,
          data: user
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  deleteUser = async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      const { userId } = req.user;
      const ipAddress = req.ip;
      
      if (targetId === userId) {
        return res.status(400).json({ success: false, error: 'BAD_REQUEST', message: 'You cannot deactivate your own account.' });
      }

      await userService.deactivateUser(userId, targetId, ipAddress);
      
      res.status(200).json({
        success: true,
        message: 'User deactivated successfully'
      });
    } catch (err) {
      next(err);
    }
  };

  getAuditLogs = async (req, res, next) => {
    try {
      const logs = await auditService.getLogs(req.query);
      res.status(200).json({
        success: true,
        data: logs
      });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = new UserController();
