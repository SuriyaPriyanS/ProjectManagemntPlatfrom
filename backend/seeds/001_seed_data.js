const bcrypt = require('bcryptjs');

exports.seed = async function(knex) {
  // Deletes ALL existing entries in dependent order
  await knex('audit_logs').del();
  await knex('tasks').del();
  await knex('projects').del();
  await knex('role_permissions').del();
  await knex('user_roles').del();
  await knex('users').del();
  await knex('permissions').del();
  await knex('roles').del();

  // Insert roles
  const roles = [
    { id: 1, name: 'admin' },
    { id: 2, name: 'manager' },
    { id: 3, name: 'member' },
    { id: 4, name: 'viewer' }
  ];
  await knex('roles').insert(roles);

  // Insert permissions
  const permissions = [
    // Project permissions
    { id: 1, name: 'projects:create', resource: 'projects', action: 'create' },
    { id: 2, name: 'projects:read', resource: 'projects', action: 'read' },
    { id: 3, name: 'projects:update', resource: 'projects', action: 'update' },
    { id: 4, name: 'projects:delete', resource: 'projects', action: 'delete' },
    // Task permissions
    { id: 5, name: 'tasks:create', resource: 'tasks', action: 'create' },
    { id: 6, name: 'tasks:read', resource: 'tasks', action: 'read' },
    { id: 7, name: 'tasks:update', resource: 'tasks', action: 'update' },
    { id: 8, name: 'tasks:delete', resource: 'tasks', action: 'delete' },
    // User permissions
    { id: 9, name: 'users:manage', resource: 'users', action: 'manage' },
    { id: 10, name: 'users:read', resource: 'users', action: 'read' },
    // Reports permission
    { id: 11, name: 'reports:view', resource: 'reports', action: 'view' }
  ];
  await knex('permissions').insert(permissions);

  // Seed role permissions (RBAC)
  const rolePermissions = [];

  // Admin (id: 1) has all permissions (1 to 11)
  for (let i = 1; i <= 11; i++) {
    rolePermissions.push({ role_id: 1, permission_id: i });
  }

  // Manager (id: 2) has all permissions (1 to 11)
  for (let i = 1; i <= 11; i++) {
    rolePermissions.push({ role_id: 2, permission_id: i });
  }

  // Member (id: 3) has projects:read, projects:update, tasks:create, tasks:read, tasks:update, tasks:delete, users:read, reports:view
  const memberPerms = [2, 3, 5, 6, 7, 8, 10, 11];
  memberPerms.forEach(pId => {
    rolePermissions.push({ role_id: 3, permission_id: pId });
  });

  // Viewer (id: 4) has projects:read, projects:update (own only checked in service), tasks:read, tasks:update (assigned only checked in service), users:read
  const viewerPerms = [2, 3, 6, 7, 10];
  viewerPerms.forEach(pId => {
    rolePermissions.push({ role_id: 4, permission_id: pId });
  });

  await knex('role_permissions').insert(rolePermissions);

  // Hash standard password: Password123!
  const passwordHash = await bcrypt.hash('Password123!', 12);

  // Insert seed users
  const users = [
    {
      id: 1,
      email: 'admin@platform.com',
      password_hash: passwordHash,
      first_name: 'Admin',
      last_name: 'User',
      is_active: 1
    },
    {
      id: 2,
      email: 'manager@platform.com',
      password_hash: passwordHash,
      first_name: 'Manager',
      last_name: 'User',
      is_active: 1
    },
    {
      id: 3,
      email: 'member@platform.com',
      password_hash: passwordHash,
      first_name: 'Member',
      last_name: 'User',
      is_active: 1
    },
    {
      id: 4,
      email: 'viewer@platform.com',
      password_hash: passwordHash,
      first_name: 'Viewer',
      last_name: 'User',
      is_active: 1
    }
  ];
  await knex('users').insert(users);

  // Assign roles to users
  const userRoles = [
    { user_id: 1, role_id: 1 }, // admin -> admin
    { user_id: 2, role_id: 2 }, // manager -> manager
    { user_id: 3, role_id: 3 }, // member -> member
    { user_id: 4, role_id: 4 }  // viewer -> viewer
  ];
  await knex('user_roles').insert(userRoles);

  // Create sample project owned by admin
  await knex('projects').insert({
    id: 1,
    owner_id: 1,
    name: 'SaaS Platform Redesign',
    description: 'Complete overhaul of the platform UI/UX and core API services.',
    status: 'active',
    start_date: '2026-06-01',
    due_date: '2026-12-31'
  });

  // Create sample tasks for the project
  await knex('tasks').insert([
    {
      project_id: 1,
      assignee_id: 3, // Assigned to Member User
      title: 'Design database schema migrations',
      description: 'Create Knex.js migrations for all target entities in project scope.',
      status: 'done',
      priority: 'high',
      due_date: '2026-06-15'
    },
    {
      project_id: 1,
      assignee_id: 3, // Assigned to Member User
      title: 'Implement JWT refresh token mechanism',
      description: 'Write auto-refresh handlers for token expiration on backend & frontend.',
      status: 'in_progress',
      priority: 'critical',
      due_date: '2026-06-25'
    },
    {
      project_id: 1,
      assignee_id: 4, // Assigned to Viewer User
      title: 'Document API endpoints using Swagger',
      description: 'Write complete reference for all routes including payload schemas.',
      status: 'todo',
      priority: 'medium',
      due_date: '2026-07-01'
    }
  ]);
};
