const projectRepository = require('../repositories/projectRepository');
const { ForbiddenError, NotFoundError } = require('../utils/errors');
const auditService = require('./auditService');

class ProjectService {
  async createProject(ownerId, data, ipAddress) {
    const project = await projectRepository.create({
      ...data,
      owner_id: ownerId
    });

    await auditService.log({
      userId: ownerId,
      action: 'project.created',
      resourceType: 'project',
      resourceId: project.id,
      ipAddress,
      newValues: project
    });

    return project;
  }

  async getProjects(filters = {}) {
    return projectRepository.findAll(filters);
  }

  async getProjectById(projectId) {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('PROJECT_NOT_FOUND');
    }
    return project;
  }

  async updateProject(projectId, userId, roles, updateData, ipAddress) {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('PROJECT_NOT_FOUND');
    }

    // RBAC: Check "Own only" for Viewers
    const isViewer = roles.includes('viewer') && !roles.includes('admin') && !roles.includes('manager') && !roles.includes('member');
    if (isViewer && project.owner_id !== userId) {
      throw new ForbiddenError('FORBIDDEN: You can only update your own projects.');
    }

    const updated = await projectRepository.update(projectId, updateData);

    await auditService.log({
      userId,
      action: 'project.updated',
      resourceType: 'project',
      resourceId: projectId,
      ipAddress,
      oldValues: project,
      newValues: updated
    });

    return updated;
  }

  async deleteProject(projectId, userId, ipAddress) {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('PROJECT_NOT_FOUND');
    }

    const updated = await projectRepository.softDelete(projectId);

    await auditService.log({
      userId,
      action: 'project.deleted',
      resourceType: 'project',
      resourceId: projectId,
      ipAddress,
      oldValues: project,
      newValues: updated
    });

    return updated;
  }

  async getProjectStats(projectId) {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('PROJECT_NOT_FOUND');
    }
    return projectRepository.getStats(projectId);
  }
}

module.exports = new ProjectService();
