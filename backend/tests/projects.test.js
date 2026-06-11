const request = require('supertest');
const app = require('../src/app');

process.env.NODE_ENV = 'test';

describe('Projects API', () => {
  let adminToken;
  let viewerToken;
  let createdProjectId;

  beforeAll(async () => {
    // Log in as admin to get token
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@platform.com', password: 'Password123!' });
    adminToken = adminRes.body.data.accessToken;

    // Log in as viewer to get token
    const viewerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'viewer@platform.com', password: 'Password123!' });
    viewerToken = viewerRes.body.data.accessToken;
  });

  it('should list projects for authenticated user', async () => {
    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].name).toBe('SaaS Platform Redesign');
  });

  it('should deny listing projects for unauthenticated user', async () => {
    const res = await request(app).get('/api/v1/projects');
    expect(res.status).toBe(401);
  });

  it('should create project as admin', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'New Internal Tool',
        description: 'Building an internal admin panel.',
        status: 'active',
        start_date: '2026-06-10',
        due_date: '2026-09-30'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('New Internal Tool');
    expect(res.body.data.owner_id).toBe(1); // Owned by admin
    
    createdProjectId = res.body.data.id;
  });

  it('should deny creating project for viewer role', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        name: 'Viewer Project',
        description: 'Should fail'
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should get project details + stats', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('New Internal Tool');
    expect(res.body.data).toHaveProperty('stats');
    expect(res.body.data.stats.total).toBe(0); // No tasks yet
  });

  it('should allow admin to update any project', async () => {
    const res = await request(app)
      .put(`/api/v1/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'New Internal Tool - Updated',
        status: 'on_hold'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('New Internal Tool - Updated');
    expect(res.body.data.status).toBe('on_hold');
  });

  it('should deny viewer updating a project they do not own', async () => {
    // createdProjectId is owned by admin (user 1), viewer (user 4) does not own it.
    const res = await request(app)
      .put(`/api/v1/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        name: 'Hacked name'
      });

    expect(res.status).toBe(403);
  });

  it('should soft-delete project as admin', async () => {
    const deleteRes = await request(app)
      .delete(`/api/v1/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(200);

    // Verify it is excluded from default lists (status archived)
    const listRes = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${adminToken}`);

    const found = listRes.body.data.find(p => p.id === createdProjectId);
    expect(found).toBeUndefined();
  });
});
