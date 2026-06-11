const express = require('express');
const projectController = require('../controllers/projectController');
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware);

// Projects CRUD
router.get('/', requirePermission('projects', 'read'), ...projectController.getProjects);
router.post('/', requirePermission('projects', 'create'), ...projectController.createProject);
router.get('/:id', requirePermission('projects', 'read'), projectController.getProjectById);
router.put('/:id', requirePermission('projects', 'update'), ...projectController.updateProject);
router.delete('/:id', requirePermission('projects', 'delete'), projectController.deleteProject);
router.get('/:id/stats', requirePermission('projects', 'read'), projectController.getProjectStats);

// Tasks under projects
router.get('/:id/tasks', requirePermission('tasks', 'read'), ...taskController.getProjectTasks);
router.post('/:id/tasks', requirePermission('tasks', 'create'), ...taskController.createTask);

module.exports = router;
