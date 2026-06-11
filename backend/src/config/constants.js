/**
 * constants.js – Shared application-level constants
 */

const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  MEMBER: 'member',
  VIEWER: 'viewer',
};

const ROLE_IDS = {
  admin: 1,
  manager: 2,
  member: 3,
  viewer: 4,
};

const PROJECT_STATUSES = ['active', 'on_hold', 'completed', 'archived'];
const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done', 'cancelled'];
const TASK_PRIORITIES = ['low', 'medium', 'high', 'critical'];

module.exports = {
  ROLES,
  ROLE_IDS,
  PROJECT_STATUSES,
  TASK_STATUSES,
  TASK_PRIORITIES,
};
