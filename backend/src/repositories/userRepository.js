const db = require('../config/database');

class UserRepository {
  async findByEmail(email) {
    return db('users').where({ email }).first();
  }

  async findById(id) {
    return db('users').where({ id }).first();
  }

  async findWithRolesById(id) {
    const user = await this.findById(id);
    if (!user) return null;

    const roles = await db('user_roles')
      .join('roles', 'user_roles.role_id', 'roles.id')
      .where('user_roles.user_id', id)
      .select('roles.name', 'roles.id');

    return {
      ...user,
      roles: roles.map(r => r.name),
      roleIds: roles.map(r => r.id)
    };
  }

  async saveRefreshToken(userId, refreshToken) {
    return db('users')
      .where({ id: userId })
      .update({ refresh_token: refreshToken, updated_at: db.fn.now() });
  }

  async getRefreshToken(userId) {
    const user = await db('users').where({ id: userId }).select('refresh_token').first();
    return user ? user.refresh_token : null;
  }

  async updateLastLogin(userId) {
    return db('users')
      .where({ id: userId })
      .update({ last_login_at: db.fn.now(), updated_at: db.fn.now() });
  }

  async findAll(filters = {}) {
    let query = db('users').select('id', 'email', 'first_name', 'last_name', 'is_active', 'last_login_at', 'created_at', 'updated_at');
    
    if (filters.hasOwnProperty('is_active')) {
      query = query.where('is_active', filters.is_active);
    }
    
    const users = await query.orderBy('created_at', 'desc');

    // Attach roles for each user
    const usersWithRoles = [];
    for (const user of users) {
      const roles = await db('user_roles')
        .join('roles', 'user_roles.role_id', 'roles.id')
        .where('user_roles.user_id', user.id)
        .select('roles.name');
      usersWithRoles.push({
        ...user,
        roles: roles.map(r => r.name)
      });
    }

    return usersWithRoles;
  }

  async create(data) {
    // Transactional insert to support user and user_roles
    return db.transaction(async (trx) => {
      const { roleId, ...userData } = data;
      const [id] = await trx('users').insert(userData);
      
      if (roleId) {
        await trx('user_roles').insert({ user_id: id, role_id: roleId });
      } else {
        // default to member (role_id: 3)
        await trx('user_roles').insert({ user_id: id, role_id: 3 });
      }

      return trx('users').where({ id }).first();
    });
  }

  async update(id, data) {
    await db('users')
      .where({ id })
      .update({ ...data, updated_at: db.fn.now() });
    return this.findById(id);
  }

  async assignRole(userId, roleId) {
    return db.transaction(async (trx) => {
      // Clear previous roles (SaaS assessment schema has composite key, let's keep it simple and clean)
      await trx('user_roles').where({ user_id: userId }).del();
      await trx('user_roles').insert({ user_id: userId, role_id: roleId });
    });
  }
}

module.exports = new UserRepository();
