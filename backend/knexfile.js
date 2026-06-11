require('dotenv').config({ path: '../.env' }); // Load from root if running inside backend
require('dotenv').config(); // Load from backend/.env if it exists

module.exports = {
  development: {
    client: 'mysql2',
    connection:  {
      host: '127.0.0.1',
      port: 3306,
      user: 'root',
      password: 'Suriya@03',
      database: 'project_management'
    },
    migrations: {
      directory: './migrations'
    },
    seeds: {
      directory: './seeds'
    }
  },

  test: {
    client: 'sqlite3',
    connection: {
      filename: ':memory:'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './migrations'
    },
    seeds: {
      directory: './seeds'
    }
  },

  production: {
    client: 'mysql2',
    connection: process.env.DATABASE_URL,
    pool: {
      min: 2,
      max: 10
    },
    migrations: {
      directory: './migrations'
    },
    seeds: {
      directory: './seeds'
    }
  }
};
