const { verifyAccessToken } = require('../utils/jwt');
const userRepository = require('../repositories/userRepository');
const { UnauthorizedError } = require('../utils/errors');

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('UNAUTHORIZED: Missing or malformed token');
    }

    const token = authHeader.split(' ')[1];
    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      throw new UnauthorizedError('UNAUTHORIZED: Invalid or expired token');
    }

    const user = await userRepository.findWithRolesById(payload.userId);
    if (!user || !user.is_active) {
      throw new UnauthorizedError('UNAUTHORIZED: User account is inactive or deleted');
    }

    // Attach user information to request
    req.user = {
      userId: user.id,
      email: user.email,
      roles: user.roles
    };

    next();
  } catch (err) {
    next(err);
  }
};
