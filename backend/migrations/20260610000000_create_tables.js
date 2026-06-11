exports.up = function(knex) {
  return knex.schema
    // Roles table
    .createTable('roles', (table) => {
      table.increments('id').unsigned().primary();
      table.string('name', 50).unique().notNullable();
    })
    // Permissions table
    .createTable('permissions', (table) => {
      table.increments('id').unsigned().primary();
      table.string('name', 100).unique().notNullable();
      table.string('resource', 50).notNullable();
      table.string('action', 50).notNullable();
    })
    // Users table
    .createTable('users', (table) => {
      table.increments('id').unsigned().primary();
      table.string('email', 255).unique().notNullable();
      table.string('password_hash', 255).notNullable();
      table.string('first_name', 100).notNullable();
      table.string('last_name', 100).notNullable();
      table.boolean('is_active').defaultTo(true);
      table.string('refresh_token', 500).nullable();
      table.timestamp('last_login_at').nullable();
      table.timestamps(true, true);
    })
    // User Roles Junction table
    .createTable('user_roles', (table) => {
      table.integer('user_id').unsigned().notNullable();
      table.integer('role_id').unsigned().notNullable();
      table.foreign('user_id').references('users.id').onDelete('CASCADE');
      table.foreign('role_id').references('roles.id').onDelete('CASCADE');
      table.primary(['user_id', 'role_id']);
    })
    // Role Permissions Junction table
    .createTable('role_permissions', (table) => {
      table.integer('role_id').unsigned().notNullable();
      table.integer('permission_id').unsigned().notNullable();
      table.foreign('role_id').references('roles.id').onDelete('CASCADE');
      table.foreign('permission_id').references('permissions.id').onDelete('CASCADE');
      table.primary(['role_id', 'permission_id']);
    })
    // Projects table
    .createTable('projects', (table) => {
      table.increments('id').unsigned().primary();
      table.integer('owner_id').unsigned().notNullable();
      table.foreign('owner_id').references('users.id').onDelete('CASCADE');
      table.string('name', 200).notNullable();
      table.text('description').nullable();
      table.enu('status', ['active', 'on_hold', 'completed', 'archived']).defaultTo('active');
      table.date('start_date').nullable();
      table.date('due_date').nullable();
      table.timestamps(true, true);
    })
    // Tasks table
    .createTable('tasks', (table) => {
      table.increments('id').unsigned().primary();
      table.integer('project_id').unsigned().notNullable();
      table.foreign('project_id').references('projects.id').onDelete('CASCADE');
      table.integer('assignee_id').unsigned().nullable();
      table.foreign('assignee_id').references('users.id').onDelete('SET NULL');
      table.string('title', 300).notNullable();
      table.text('description').nullable();
      table.enu('status', ['todo', 'in_progress', 'in_review', 'done', 'cancelled']).defaultTo('todo');
      table.enu('priority', ['low', 'medium', 'high', 'critical']).defaultTo('medium');
      table.date('due_date').nullable();
      table.timestamps(true, true);
    })
    // Audit Logs table
    .createTable('audit_logs', (table) => {
      table.bigIncrements('id').unsigned().primary();
      table.integer('user_id').unsigned().nullable();
      table.foreign('user_id').references('users.id').onDelete('SET NULL');
      table.string('action', 100).notNullable();
      table.string('resource_type', 50).notNullable();
      table.integer('resource_id').unsigned().nullable();
      table.string('ip_address', 45).nullable();
      table.text('old_values').nullable(); // JSON stored as text
      table.text('new_values').nullable(); // JSON stored as text
      table.timestamp('created_at').defaultTo(knex.fn.now());
    });
};

exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists('audit_logs')
    .dropTableIfExists('tasks')
    .dropTableIfExists('projects')
    .dropTableIfExists('role_permissions')
    .dropTableIfExists('user_roles')
    .dropTableIfExists('users')
    .dropTableIfExists('permissions')
    .dropTableIfExists('roles');
};
