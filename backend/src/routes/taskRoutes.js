const express = require('express');
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware);

router.get('/:id', requirePermission('tasks', 'read'), taskController.getTaskById);
router.put('/:id', requirePermission('tasks', 'update'), ...taskController.updateTask);
router.delete('/:id', requirePermission('tasks', 'delete'), taskController.deleteTask);
router.patch('/:id/status', requirePermission('tasks', 'update'), ...taskController.updateTaskStatus);

module.exports = router;
