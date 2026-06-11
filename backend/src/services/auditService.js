const auditRepository = require('../repositories/auditRepository');
const logger = require('../utils/logger');

class AuditService {
  async log({ userId, action, resourceType, resourceId, ipAddress, oldValues, newValues }) {
    try {
      await auditRepository.create({
        user_id: userId || null,
        action,
        resource_type: resourceType,
        resource_id: resourceId || null,
        ip_address: ipAddress || null,
        old_values: oldValues || null,
        new_values: newValues || null
      });
      logger.info(`Audit logged: ${action} on ${resourceType} ID ${resourceId} by User ${userId}`);
    } catch (err) {
      logger.error('Failed to write audit log:', err);
    }
  }

  async getLogs(filters = {}) {
    return auditRepository.findAll(filters);
  }
}

module.exports = new AuditService();
