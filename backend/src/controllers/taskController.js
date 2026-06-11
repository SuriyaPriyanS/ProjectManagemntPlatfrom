const { z } = require('zod');
const taskService = require('../services/taskService');
const validate = require('../middleware/validate');

const createTaskSchema = z.object({
  title: z.string().min(3, 'Task title must be at least 3 characters long').max(300),
  description: z.string().nullable().optional(),
  status: z.enum(['todo', 'in_progress', 'in_review', 'done', 'cancelled']).default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').nullable().optional(),
  assignee_id: z.preprocess((val) => val ? Number(val) : null, z.number().int().positive().nullable()).optional()
});

const updateTaskSchema = z.object({
  title: z.string().min(3).max(300).optional(),
  description: z.string().nullable().optional(),
  status: z.enum(['todo', 'in_progress', 'in_review', 'done', 'cancelled']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').nullable().optional(),
  assignee_id: z.preprocess((val) => val ? Number(val) : null, z.number().int().positive().nullable()).optional()
});

const patchTaskStatusSchema = z.object({
  status: z.enum(['todo', 'in_progress', 'in_review', 'done', 'cancelled'])
});

const listTasksQuerySchema = z.object({
  status: z.enum(['todo', 'in_progress', 'in_review', 'done', 'cancelled']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  assigneeId: z.preprocess((val) => val ? Number(val) : undefined, z.number().int().positive()).optional(),
  search: z.string().optional()
});

class TaskController {
  getProjectTasks = [
    validate(listTasksQuerySchema, 'query'),
    async (req, res, next) => {
      try {
        const projectId = Number(req.params.id);
        const tasks = await taskService.getTasks(projectId, req.query);
        
        res.status(200).json({
          success: true,
          data: tasks
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  createTask = [
    validate(createTaskSchema),
    async (req, res, next) => {
      try {
        const projectId = Number(req.params.id);
        const { userId } = req.user;
        const ipAddress = req.ip;
        
        const task = await taskService.createTask(userId, projectId, req.body, ipAddress);
        
        res.status(201).json({
          success: true,
          data: task
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  getTaskById = async (req, res, next) => {
    try {
      const taskId = Number(req.params.id);
      const task = await taskService.getTaskById(taskId);
      
      res.status(200).json({
        success: true,
        data: task
      });
    } catch (err) {
      next(err);
    }
  };

  updateTask = [
    validate(updateTaskSchema),
    async (req, res, next) => {
      try {
        const taskId = Number(req.params.id);
        const { userId, roles } = req.user;
        const ipAddress = req.ip;
        
        const task = await taskService.updateTask(taskId, userId, roles, req.body, ipAddress);
        
        res.status(200).json({
          success: true,
          data: task
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  deleteTask = async (req, res, next) => {
    try {
      const taskId = Number(req.params.id);
      const { userId } = req.user;
      const ipAddress = req.ip;
      
      await taskService.deleteTask(taskId, userId, ipAddress);
      
      res.status(200).json({
        success: true,
        message: 'Task deleted successfully'
      });
    } catch (err) {
      next(err);
    }
  };

  updateTaskStatus = [
    validate(patchTaskStatusSchema),
    async (req, res, next) => {
      try {
        const taskId = Number(req.params.id);
        const { userId, roles } = req.user;
        const { status } = req.body;
        const ipAddress = req.ip;
        
        const task = await taskService.updateTask(taskId, userId, roles, { status }, ipAddress);
        
        res.status(200).json({
          success: true,
          data: task
        });
      } catch (err) {
        next(err);
      }
    }
  ];
}

module.exports = new TaskController();
