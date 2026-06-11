const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const { NotFoundError, ValidationError } = require('../utils/errors');
const auditService = require('./auditService');

class UserService {
  async getUsers(filters = {}) {
    return userRepository.findAll(filters);
  }

  async getUserById(id) {
    const user = await userRepository.findWithRolesById(id);
    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND');
    }
    // Sanitize password_hash
    const { password_hash, refresh_token, ...safeUser } = user;
    return safeUser;
  }

  async inviteUser(adminUserId, data, ipAddress) {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) {
      throw new ValidationError('EMAIL_ALREADY_EXISTS', [{ field: 'email', message: 'Email address is already in use.' }]);
    }

    // Default password for invited users
    const defaultPassword = 'Password123!';
    const passwordHash = await bcrypt.hash(defaultPassword, 12);

    const user = await userRepository.create({
      email: data.email,
      password_hash: passwordHash,
      first_name: data.first_name,
      last_name: data.last_name,
      is_active: 1,
      roleId: data.roleId
    });

    const fullUser = await userRepository.findWithRolesById(user.id);

    await auditService.log({
      userId: adminUserId,
      action: 'user.invited',
      resourceType: 'user',
      resourceId: user.id,
      ipAddress,
      newValues: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        roles: fullUser.roles
      }
    });

    return {
      ...user,
      roles: fullUser.roles
    };
  }

  async updateUser(userId, data, ipAddress) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND');
    }

    const updated = await userRepository.update(userId, data);

    await auditService.log({
      userId,
      action: 'user.updated',
      resourceType: 'user',
      resourceId: userId,
      ipAddress,
      oldValues: { first_name: user.first_name, last_name: user.last_name },
      newValues: { first_name: updated.first_name, last_name: updated.last_name }
    });

    const fullUser = await userRepository.findWithRolesById(userId);
    const { password_hash, refresh_token, ...safeUser } = fullUser;
    return safeUser;
  }

  async updateUserRoles(adminUserId, targetUserId, roleId, ipAddress) {
    const user = await userRepository.findWithRolesById(targetUserId);
    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND');
    }

    await userRepository.assignRole(targetUserId, roleId);
    const updatedUser = await userRepository.findWithRolesById(targetUserId);

    await auditService.log({
      userId: adminUserId,
      action: 'user.roles_updated',
      resourceType: 'user',
      resourceId: targetUserId,
      ipAddress,
      oldValues: { roles: user.roles },
      newValues: { roles: updatedUser.roles }
    });

    const { password_hash, refresh_token, ...safeUser } = updatedUser;
    return safeUser;
  }

  async deactivateUser(adminUserId, targetUserId, ipAddress) {
    const user = await userRepository.findById(targetUserId);
    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND');
    }

    await userRepository.update(targetUserId, { is_active: 0 });

    await auditService.log({
      userId: adminUserId,
      action: 'user.deactivated',
      resourceType: 'user',
      resourceId: targetUserId,
      ipAddress
    });
  }
}

module.exports = new UserService();
