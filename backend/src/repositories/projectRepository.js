const db = require('../config/database');

class ProjectRepository {
  async findAll(filters = {}) {
    let query = db('projects')
      .join('users', 'projects.owner_id', 'users.id')
      .select(
        'projects.*',
        'users.first_name as owner_first_name',
        'users.last_name as owner_last_name',
        'users.email as owner_email'
      );

    if (filters.status) {
      query = query.where('projects.status', filters.status);
    } else {
      // By default, exclude archived projects unless requested
      query = query.whereNot('projects.status', 'archived');
    }

    if (filters.ownerId) {
      query = query.where('projects.owner_id', filters.ownerId);
    }

    if (filters.search) {
      const searchPattern = `%${filters.search}%`;
      query = query.where((builder) => {
        builder.where('projects.name', 'like', searchPattern)
               .orWhere('projects.description', 'like', searchPattern);
      });
    }

    return query.orderBy('projects.created_at', 'desc');
  }

  async findById(projectId) {
    return db('projects')
      .join('users', 'projects.owner_id', 'users.id')
      .select(
        'projects.*',
        'users.first_name as owner_first_name',
        'users.last_name as owner_last_name',
        'users.email as owner_email'
      )
      .where('projects.id', projectId)
      .first();
  }

  async create(data) {
    const [id] = await db('projects').insert(data);
    return this.findById(id);
  }

  async update(projectId, data) {
    await db('projects')
      .where({ id: projectId })
      .update({ ...data, updated_at: db.fn.now() });
    return this.findById(projectId);
  }

  async softDelete(projectId) {
    return this.update(projectId, { status: 'archived' });
  }

  async getStats(projectId) {
    // Returns counts of tasks per status, and completion rate
    const tasks = await db('tasks').where({ project_id: projectId }).select('status');
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'done').length;
    const stats = {
      total,
      completed,
      todo: tasks.filter(t => t.status === 'todo').length,
      in_progress: tasks.filter(t => t.status === 'in_progress').length,
      in_review: tasks.filter(t => t.status === 'in_review').length,
      cancelled: tasks.filter(t => t.status === 'cancelled').length,
      progress: total > 0 ? Math.round((completed / total) * 100) : 0
    };
    return stats;
  }
}

module.exports = new ProjectRepository();
