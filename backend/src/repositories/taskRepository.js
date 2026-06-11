const db = require('../config/database');

class TaskRepository {
  async findAll(projectId, filters = {}) {
    let query = db('tasks')
      .leftJoin('users as assignee', 'tasks.assignee_id', 'assignee.id')
      .select(
        'tasks.*',
        'assignee.first_name as assignee_first_name',
        'assignee.last_name as assignee_last_name',
        'assignee.email as assignee_email'
      )
      .where('tasks.project_id', projectId);

    if (filters.status) {
      query = query.where('tasks.status', filters.status);
    }
    
    if (filters.priority) {
      query = query.where('tasks.priority', filters.priority);
    }

    if (filters.assigneeId) {
      query = query.where('tasks.assignee_id', filters.assigneeId);
    }

    if (filters.search) {
      const searchPattern = `%${filters.search}%`;
      query = query.where((builder) => {
        builder.where('tasks.title', 'like', searchPattern)
               .orWhere('tasks.description', 'like', searchPattern);
      });
    }

    return query.orderBy('tasks.created_at', 'asc');
  }

  async findById(taskId) {
    return db('tasks')
      .leftJoin('users as assignee', 'tasks.assignee_id', 'assignee.id')
      .select(
        'tasks.*',
        'assignee.first_name as assignee_first_name',
        'assignee.last_name as assignee_last_name',
        'assignee.email as assignee_email'
      )
      .where('tasks.id', taskId)
      .first();
  }

  async create(data) {
    const [id] = await db('tasks').insert(data);
    return this.findById(id);
  }

  async update(taskId, data) {
    await db('tasks')
      .where({ id: taskId })
      .update({ ...data, updated_at: db.fn.now() });
    return this.findById(taskId);
  }

  async delete(taskId) {
    return db('tasks').where({ id: taskId }).del();
  }
}

module.exports = new TaskRepository();
