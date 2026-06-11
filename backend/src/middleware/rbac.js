const permissionRepository = require('../repositories/permissionRepository');
const { ForbiddenError } = require('../utils/errors');

const requirePermission = (resource, action) => async (req, res, next) => {
  try {
    const { userId } = req.user;
    const permissionName = `${resource}:${action}`;

    const hasPermission = await permissionRepository.userHasPermission(userId, permissionName);
    if (!hasPermission) {
      throw new ForbiddenError(`FORBIDDEN: Insufficient permissions for "${permissionName}"`);
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { requirePermission };
