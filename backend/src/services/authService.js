const bcrypt = require('bcryptjs');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const userRepository = require('../repositories/userRepository');
const permissionRepository = require('../repositories/permissionRepository');
const { UnauthorizedError, ValidationError } = require('../utils/errors');
const auditService = require('./auditService');

const ROLE_MAP = {
  admin: 1,
  manager: 2,
  member: 3,
  viewer: 4
};

class AuthService {
  async register(data, ipAddress) {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) {
      throw new ValidationError('EMAIL_ALREADY_EXISTS', [{ field: 'email', message: 'Email address is already in use.' }]);
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    
    const roleId = ROLE_MAP[data.role] || 3; // default to member (roleId: 3)

    const user = await userRepository.create({
      email: data.email,
      password_hash: passwordHash,
      first_name: data.first_name,
      last_name: data.last_name,
      is_active: 1,
      roleId
    });

    const fullUser = await userRepository.findWithRolesById(user.id);
    const permissions = await permissionRepository.findPermissionsByUser(user.id);

    // Audit log
    await auditService.log({
      userId: user.id,
      action: 'user.registered',
      resourceType: 'user',
      resourceId: user.id,
      ipAddress,
      newValues: { email: user.email, registered_at: new Date() }
    });

    return {
      id: fullUser.id,
      email: fullUser.email,
      first_name: fullUser.first_name,
      last_name: fullUser.last_name,
      roles: fullUser.roles,
      permissions
    };
  }

  async login(email, password, ipAddress) {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.is_active) {
      throw new UnauthorizedError('INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      throw new UnauthorizedError('INVALID_CREDENTIALS');
    }

    const payload = { userId: user.id, email: user.email };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await userRepository.saveRefreshToken(user.id, refreshToken);
    await userRepository.updateLastLogin(user.id);

    const fullUser = await userRepository.findWithRolesById(user.id);
    const permissions = await permissionRepository.findPermissionsByUser(user.id);

    // Audit log
    await auditService.log({
      userId: user.id,
      action: 'user.login',
      resourceType: 'user',
      resourceId: user.id,
      ipAddress,
      newValues: { email: user.email, login_at: new Date() }
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: fullUser.id,
        email: fullUser.email,
        first_name: fullUser.first_name,
        last_name: fullUser.last_name,
        roles: fullUser.roles,
        permissions
      }
    };
  }

  async refresh(token) {
    try {
      const payload = verifyRefreshToken(token);
      const user = await userRepository.findById(payload.userId);

      if (!user || !user.is_active) {
        throw new UnauthorizedError('UNAUTHORIZED');
      }

      const storedToken = await userRepository.getRefreshToken(user.id);
      if (storedToken !== token) {
        // Reuse detection: clear token and throw unauthorized
        await userRepository.saveRefreshToken(user.id, null);
        throw new UnauthorizedError('UNAUTHORIZED');
      }

      // Rotate tokens
      const newPayload = { userId: user.id, email: user.email };
      const newAccessToken = generateAccessToken(newPayload);
      const newRefreshToken = generateRefreshToken(newPayload);

      await userRepository.saveRefreshToken(user.id, newRefreshToken);

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      };
    } catch (err) {
      throw new UnauthorizedError('UNAUTHORIZED');
    }
  }

  async logout(userId, ipAddress) {
    await userRepository.saveRefreshToken(userId, null);
    
    await auditService.log({
      userId,
      action: 'user.logout',
      resourceType: 'user',
      resourceId: userId,
      ipAddress
    });
  }

  async changePassword(userId, oldPassword, newPassword, ipAddress) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('UNAUTHORIZED');
    }

    const valid = await bcrypt.compare(oldPassword, user.password_hash);
    if (!valid) {
      throw new ValidationError('INVALID_OLD_PASSWORD');
    }

    if (newPassword.length < 8) {
      throw new ValidationError('PASSWORD_TOO_SHORT', [{ field: 'newPassword', message: 'Password must be at least 8 characters' }]);
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await userRepository.update(userId, { password_hash: newHash });

    await auditService.log({
      userId,
      action: 'user.password_changed',
      resourceType: 'user',
      resourceId: userId,
      ipAddress
    });
  }

  async getMe(userId) {
    const fullUser = await userRepository.findWithRolesById(userId);
    if (!fullUser || !fullUser.is_active) {
      throw new UnauthorizedError('UNAUTHORIZED');
    }

    const permissions = await permissionRepository.findPermissionsByUser(userId);

    return {
      id: fullUser.id,
      email: fullUser.email,
      first_name: fullUser.first_name,
      last_name: fullUser.last_name,
      roles: fullUser.roles,
      permissions
    };
  }
}

module.exports = new AuthService();
