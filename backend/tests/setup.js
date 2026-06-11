const db = require('../src/config/database');

beforeAll(async () => {
  // Run migrations and seeds programmatically on test database (in-memory SQLite)
  await db.migrate.latest();
  await db.seed.run();
});

afterAll(async () => {
  // Clean up database connection
  await db.destroy();
});
