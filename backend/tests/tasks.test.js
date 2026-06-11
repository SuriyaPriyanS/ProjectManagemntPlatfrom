const request = require('supertest');
const app = require('../src/app');

process.env.NODE_ENV = 'test';

describe('Tasks API', () => {
  let adminToken;
  let memberToken;
  let viewerToken;
  let createdTaskId;

  beforeAll(async () => {
    // Log in as admin to get token
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@platform.com', password: 'Password123!' });
    adminToken = adminRes.body.data.accessToken;

    // Log in as member to get token
    const memberRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'member@platform.com', password: 'Password123!' });
    memberToken = memberRes.body.data.accessToken;

    // Log in as viewer to get token
    const viewerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'viewer@platform.com', password: 'Password123!' });
    viewerToken = viewerRes.body.data.accessToken;
  });

  it('should list tasks for project 1', async () => {
    const res = await request(app)
      .get('/api/v1/projects/1/tasks')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(3); // Seeding puts 3 tasks
  });

  it('should create task in project 1 as member', async () => {
    const res = await request(app)
      .post('/api/v1/projects/1/tasks')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Complete test suite integration',
        description: 'Verify all database repositories and controller handlers.',
        status: 'todo',
        priority: 'high',
        due_date: '2026-06-20',
        assignee_id: 3 // Member user
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Complete test suite integration');
    expect(res.body.data.assignee_id).toBe(3);
    
    createdTaskId = res.body.data.id;
  });

  it('should allow member to update task details', async () => {
    const res = await request(app)
      .put(`/api/v1/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Complete test suite integration - Updated',
        status: 'in_progress'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Complete test suite integration - Updated');
    expect(res.body.data.status).toBe('in_progress');
  });

  it('should deny viewer from updating a task not assigned to them', async () => {
    // Task createdTaskId is assigned to Member (user 3), Viewer (user 4) is trying to update it
    const res = await request(app)
      .put(`/api/v1/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        status: 'done'
      });

    expect(res.status).toBe(403);
  });

  it('should allow viewer to update a task assigned to them', async () => {
    // Task 3 is assigned to Viewer (user 4) in the seeds
    const res = await request(app)
      .patch('/api/v1/tasks/3/status')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        status: 'done'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('done');
  });

  it('should delete task as admin', async () => {
    const res = await request(app)
      .delete(`/api/v1/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);

    // Verify it is gone
    const verifyRes = await request(app)
      .get(`/api/v1/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(verifyRes.status).toBe(404);
  });
});
