const express = require('express');
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware);

router.get('/', requirePermission('users', 'read'), userController.getUsers);
router.post('/invite', requirePermission('users', 'manage'), ...userController.inviteUser);

// Audit logs route (for dashboard analytics overview)
router.get('/audit', requirePermission('reports', 'view'), userController.getAuditLogs);

router.get('/:id', requirePermission('users', 'read'), userController.getUserById);
router.put('/:id', ...userController.updateUser); // Authorization checked inside controller (own profile or admin/manager)
router.put('/:id/roles', requirePermission('users', 'manage'), ...userController.updateUserRoles);
router.delete('/:id', requirePermission('users', 'manage'), userController.deleteUser);

module.exports = router;
