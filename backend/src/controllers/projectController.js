const { z } = require('zod');
const projectService = require('../services/projectService');
const validate = require('../middleware/validate');

const createProjectSchema = z.object({
  name: z.string().min(3, 'Project name must be at least 3 characters long').max(200),
  description: z.string().nullable().optional(),
  status: z.enum(['active', 'on_hold', 'completed', 'archived']).default('active'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').nullable().optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').nullable().optional()
});

const updateProjectSchema = z.object({
  name: z.string().min(3, 'Project name must be at least 3 characters long').max(200).optional(),
  description: z.string().nullable().optional(),
  status: z.enum(['active', 'on_hold', 'completed', 'archived']).optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').nullable().optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').nullable().optional()
});

const listProjectsQuerySchema = z.object({
  status: z.enum(['active', 'on_hold', 'completed', 'archived']).optional(),
  ownerId: z.preprocess((val) => val ? Number(val) : undefined, z.number().int().positive()).optional(),
  search: z.string().optional(),
  page: z.preprocess((val) => val ? Number(val) : undefined, z.number().int().positive().default(1)).optional(),
  limit: z.preprocess((val) => val ? Number(val) : undefined, z.number().int().positive().default(20)).optional()
});

class ProjectController {
  getProjects = [
    validate(listProjectsQuerySchema, 'query'),
    async (req, res, next) => {
      try {
        const filters = req.query;
        const page = filters.page || 1;
        const limit = filters.limit || 20;
        
        const allProjects = await projectService.getProjects(filters);
        
        // Manual pagination
        const total = allProjects.length;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedProjects = allProjects.slice(startIndex, endIndex);

        res.status(200).json({
          success: true,
          data: paginatedProjects,
          meta: {
            total,
            page,
            limit
          }
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  createProject = [
    validate(createProjectSchema),
    async (req, res, next) => {
      try {
        const { userId } = req.user;
        const ipAddress = req.ip;
        
        const project = await projectService.createProject(userId, req.body, ipAddress);
        
        res.status(201).json({
          success: true,
          data: project
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  getProjectById = async (req, res, next) => {
    try {
      const projectId = Number(req.params.id);
      const project = await projectService.getProjectById(projectId);
      const stats = await projectService.getProjectStats(projectId);
      
      res.status(200).json({
        success: true,
        data: {
          ...project,
          stats
        }
      });
    } catch (err) {
      next(err);
    }
  };

  updateProject = [
    validate(updateProjectSchema),
    async (req, res, next) => {
      try {
        const projectId = Number(req.params.id);
        const { userId, roles } = req.user;
        const ipAddress = req.ip;
        
        const project = await projectService.updateProject(projectId, userId, roles, req.body, ipAddress);
        
        res.status(200).json({
          success: true,
          data: project
        });
      } catch (err) {
        next(err);
      }
    }
  ];

  deleteProject = async (req, res, next) => {
    try {
      const projectId = Number(req.params.id);
      const { userId } = req.user;
      const ipAddress = req.ip;
      
      await projectService.deleteProject(projectId, userId, ipAddress);
      
      res.status(200).json({
        success: true,
        message: 'Project soft-deleted successfully'
      });
    } catch (err) {
      next(err);
    }
  };

  getProjectStats = async (req, res, next) => {
    try {
      const projectId = Number(req.params.id);
      const stats = await projectService.getProjectStats(projectId);
      
      res.status(200).json({
        success: true,
        data: stats
      });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = new ProjectController();
