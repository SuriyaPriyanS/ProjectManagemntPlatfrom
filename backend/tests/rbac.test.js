const request = require('supertest');
const app = require('../src/app');

process.env.NODE_ENV = 'test';

describe('RBAC Middleware & Security', () => {
  let adminToken;
  let viewerToken;
  let memberToken;
  let managerToken;

  beforeAll(async () => {
    const [adminRes, viewerRes, memberRes, managerRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ email: 'admin@platform.com', password: 'Password123!' }),
      request(app).post('/api/v1/auth/login').send({ email: 'viewer@platform.com', password: 'Password123!' }),
      request(app).post('/api/v1/auth/login').send({ email: 'member@platform.com', password: 'Password123!' }),
      request(app).post('/api/v1/auth/login').send({ email: 'manager@platform.com', password: 'Password123!' }),
    ]);
    adminToken = adminRes.body.data.accessToken;
    viewerToken = viewerRes.body.data.accessToken;
    memberToken = memberRes.body.data.accessToken;
    managerToken = managerRes.body.data.accessToken;
  });

  describe('Authentication Guard', () => {
    it('should return 401 for missing token on protected route', async () => {
      const res = await request(app).get('/api/v1/projects');
      expect(res.status).toBe(401);
    });

    it('should return 401 for invalid/malformed token', async () => {
      const res = await request(app)
        .get('/api/v1/projects')
        .set('Authorization', 'Bearer invalid_token_string');
      expect(res.status).toBe(401);
    });

    it('should return 401 for expired token format', async () => {
      const res = await request(app)
        .get('/api/v1/projects')
        .set('Authorization', 'NotBearer sometoken');
      expect(res.status).toBe(401);
    });
  });

  describe('RBAC Permission Guard', () => {
    it('admin should have projects:create permission', async () => {
      const res = await request(app)
        .post('/api/v1/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Admin RBAC Test Project', status: 'active' });
      expect(res.status).toBe(201);
    });

    it('viewer should NOT have projects:create permission', async () => {
      const res = await request(app)
        .post('/api/v1/projects')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ name: 'Viewer Unauthorized Project', status: 'active' });
      expect(res.status).toBe(403);
    });

    it('member should have tasks:create permission', async () => {
      const res = await request(app)
        .post('/api/v1/projects/1/tasks')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ title: 'Member creates task', priority: 'low' });
      expect(res.status).toBe(201);
    });

    it('viewer should NOT have tasks:delete permission', async () => {
      const res = await request(app)
        .delete('/api/v1/tasks/1')
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.status).toBe(403);
    });

    it('viewer should NOT have users:manage permission (invite)', async () => {
      const res = await request(app)
        .post('/api/v1/users/invite')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ email: 'test@test.com', first_name: 'A', last_name: 'B', roleId: 3 });
      expect(res.status).toBe(403);
    });

    it('manager should have users:manage permission (invite)', async () => {
      const res = await request(app)
        .post('/api/v1/users/invite')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ email: 'managed_invite@platform.com', first_name: 'Managed', last_name: 'Invite', roleId: 3 });
      expect(res.status).toBe(201);
    });
  });

  describe('Input Validation', () => {
    it('should reject login with missing email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ password: 'Password123!' });
      expect(res.status).toBe(422);
      expect(res.body.error).toBe('VALIDATION_ERROR');
    });

    it('should reject login with invalid email format', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'not-an-email', password: 'Password123!' });
      expect(res.status).toBe(422);
    });

    it('should reject project creation with too-short name', async () => {
      const res = await request(app)
        .post('/api/v1/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'AB' }); // min 3 chars
      expect(res.status).toBe(422);
      expect(res.body.details).toBeDefined();
    });

    it('should reject task with invalid status', async () => {
      const res = await request(app)
        .post('/api/v1/projects/1/tasks')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Valid task title', status: 'invalid_status' });
      expect(res.status).toBe(422);
    });
  });

  describe('Health Check', () => {
    it('should return UP on /health endpoint', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('UP');
    });
  });
});
