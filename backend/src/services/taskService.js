const taskRepository = require('../repositories/taskRepository');
const projectRepository = require('../repositories/projectRepository');
const { ForbiddenError, NotFoundError } = require('../utils/errors');
const auditService = require('./auditService');

class TaskService {
  async createTask(userId, projectId, data, ipAddress) {
    // Check if project exists
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('PROJECT_NOT_FOUND');
    }

    const task = await taskRepository.create({
      ...data,
      project_id: projectId
    });

    await auditService.log({
      userId,
      action: 'task.created',
      resourceType: 'task',
      resourceId: task.id,
      ipAddress,
      newValues: task
    });

    return task;
  }

  async getTasks(projectId, filters = {}) {
    // Check if project exists
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('PROJECT_NOT_FOUND');
    }
    return taskRepository.findAll(projectId, filters);
  }

  async getTaskById(taskId) {
    const task = await taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError('TASK_NOT_FOUND');
    }
    return task;
  }

  async updateTask(taskId, userId, roles, updateData, ipAddress) {
    const task = await taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError('TASK_NOT_FOUND');
    }

    // RBAC: Check "Assigned only" for Viewers
    const isViewer = roles.includes('viewer') && !roles.includes('admin') && !roles.includes('manager') && !roles.includes('member');
    if (isViewer && task.assignee_id !== userId) {
      throw new ForbiddenError('FORBIDDEN: You can only update tasks assigned to you.');
    }

    const updated = await taskRepository.update(taskId, updateData);

    await auditService.log({
      userId,
      action: 'task.updated',
      resourceType: 'task',
      resourceId: taskId,
      ipAddress,
      oldValues: task,
      newValues: updated
    });

    return updated;
  }

  async deleteTask(taskId, userId, ipAddress) {
    const task = await taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError('TASK_NOT_FOUND');
    }

    await taskRepository.delete(taskId);

    await auditService.log({
      userId,
      action: 'task.deleted',
      resourceType: 'task',
      resourceId: taskId,
      ipAddress,
      oldValues: task
    });
  }
}

module.exports = new TaskService();
