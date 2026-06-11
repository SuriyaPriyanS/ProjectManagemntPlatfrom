const request = require('supertest');
const app = require('../src/app');

// Override environment to test
process.env.NODE_ENV = 'test';

describe('Authentication API', () => {
  let accessToken;
  let refreshToken;

  it('should login successfully with correct credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@platform.com',
        password: 'Password123!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');
    expect(res.body.data.user.email).toBe('admin@platform.com');
    expect(res.body.data.user.roles).toContain('admin');
    
    accessToken = res.body.data.accessToken;
    refreshToken = res.body.data.refreshToken;
  });

  it('should fail login with incorrect password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@platform.com',
        password: 'wrongpassword'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('INVALID_CREDENTIALS');
  });

  it('should fail login with non-existent user', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'nonexistent@platform.com',
        password: 'Password123!'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should get current user profile using access token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('admin@platform.com');
    expect(res.body.data.roles).toContain('admin');
  });

  it('should rotate tokens using refresh token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');
    
    // Test me with new access token
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${res.body.data.accessToken}`);
    
    expect(meRes.status).toBe(200);
  });

  describe('Registration API', () => {
    it('should register a new user successfully', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'new_register_user@platform.com',
          password: 'Password123!',
          first_name: 'John',
          last_name: 'Doe',
          role: 'member'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.email).toBe('new_register_user@platform.com');
      expect(res.body.data.roles).toContain('member');
    });

    it('should fail registration if email is already in use', async () => {
      // First registration
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'dup_register_user@platform.com',
          password: 'Password123!',
          first_name: 'Duplicate',
          last_name: 'User',
          role: 'member'
        });

      // Second registration with same email
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'dup_register_user@platform.com',
          password: 'Password123!',
          first_name: 'Duplicate2',
          last_name: 'User2',
          role: 'viewer'
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('should fail registration with invalid input', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'invalid-email',
          password: 'short',
          first_name: '',
          last_name: '',
          role: 'invalid-role'
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });
  });
});
