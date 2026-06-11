const db = require('../config/database');

class AuditRepository {
  async create(data) {
    const formattedData = {
      ...data,
      old_values: data.old_values ? JSON.stringify(data.old_values) : null,
      new_values: data.new_values ? JSON.stringify(data.new_values) : null
    };
    
    const [id] = await db('audit_logs').insert(formattedData);
    return db('audit_logs').where({ id }).first();
  }

  async findAll(filters = {}) {
    let query = db('audit_logs')
      .leftJoin('users', 'audit_logs.user_id', 'users.id')
      .select(
        'audit_logs.*',
        'users.first_name as user_first_name',
        'users.last_name as user_last_name',
        'users.email as user_email'
      );

    if (filters.userId) {
      query = query.where('audit_logs.user_id', filters.userId);
    }
    if (filters.resourceType) {
      query = query.where('audit_logs.resource_type', filters.resourceType);
    }
    if (filters.resourceId) {
      query = query.where('audit_logs.resource_id', filters.resourceId);
    }

    const logs = await query.orderBy('audit_logs.created_at', 'desc').limit(filters.limit || 50);

    return logs.map(log => ({
      ...log,
      old_values: log.old_values ? JSON.parse(log.old_values) : null,
      new_values: log.new_values ? JSON.parse(log.new_values) : null
    }));
  }
}

module.exports = new AuditRepository();
