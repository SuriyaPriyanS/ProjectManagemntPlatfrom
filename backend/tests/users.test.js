const request = require('supertest');
const app = require('../src/app');

process.env.NODE_ENV = 'test';

describe('Users API', () => {
  let adminToken;
  let viewerToken;
  let memberToken;
  let invitedUserId;

  beforeAll(async () => {
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@platform.com', password: 'Password123!' });
    adminToken = adminRes.body.data.accessToken;

    const viewerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'viewer@platform.com', password: 'Password123!' });
    viewerToken = viewerRes.body.data.accessToken;

    const memberRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'member@platform.com', password: 'Password123!' });
    memberToken = memberRes.body.data.accessToken;
  });

  it('should list all users as admin', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(4);
  });

  it('should list all users as viewer (users:read permission)', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should deny user listing for unauthenticated request', async () => {
    const res = await request(app).get('/api/v1/users');
    expect(res.status).toBe(401);
  });

  it('should invite a new member user as admin', async () => {
    const res = await request(app)
      .post('/api/v1/users/invite')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'newmember@platform.com',
        first_name: 'New',
        last_name: 'Member',
        roleId: 3
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('newmember@platform.com');
    expect(res.body.data.roles).toContain('member');

    invitedUserId = res.body.data.id;
  });

  it('should deny inviting users as viewer (no users:manage)', async () => {
    const res = await request(app)
      .post('/api/v1/users/invite')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        email: 'hacker@platform.com',
        first_name: 'Hack',
        last_name: 'Attempt',
        roleId: 1
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should allow admin to reassign user roles', async () => {
    const res = await request(app)
      .put(`/api/v1/users/${invitedUserId}/roles`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roleId: 2 }); // Promote to manager

    expect(res.status).toBe(200);
    expect(res.body.data.roles).toContain('manager');
  });

  it('should allow admin to deactivate a user', async () => {
    const res = await request(app)
      .delete(`/api/v1/users/${invitedUserId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/deactivated/i);
  });

  it('should deny viewer from deactivating users', async () => {
    const res = await request(app)
      .delete('/api/v1/users/3')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(403);
  });

  it('should allow user to update own profile', async () => {
    const res = await request(app)
      .put('/api/v1/users/3')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ first_name: 'Updated' });

    expect(res.status).toBe(200);
    expect(res.body.data.first_name).toBe('Updated');
  });
});
