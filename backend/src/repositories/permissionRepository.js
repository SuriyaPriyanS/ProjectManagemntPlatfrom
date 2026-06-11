const db = require('../config/database');

class PermissionRepository {
  async userHasPermission(userId, permissionName) {
    const result = await db('user_roles')
      .join('roles', 'user_roles.role_id', 'roles.id')
      .join('role_permissions', 'roles.id', 'role_permissions.role_id')
      .join('permissions', 'role_permissions.permission_id', 'permissions.id')
      .where('user_roles.user_id', userId)
      .where('permissions.name', permissionName)
      .first();
    return !!result;
  }

  async findPermissionsByUser(userId) {
    const rows = await db('user_roles')
      .join('roles', 'user_roles.role_id', 'roles.id')
      .join('role_permissions', 'roles.id', 'role_permissions.role_id')
      .join('permissions', 'role_permissions.permission_id', 'permissions.id')
      .where('user_roles.user_id', userId)
      .select('permissions.name');
    return [...new Set(rows.map(r => r.name))];
  }
}

module.exports = new PermissionRepository();
