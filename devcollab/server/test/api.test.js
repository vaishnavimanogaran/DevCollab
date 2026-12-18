import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import request from 'supertest';

const registerUser = jest.fn();
const loginUser = jest.fn();

jest.unstable_mockModule('../src/services/auth.service.js', () => ({
  registerUser,
  loginUser,
}));

const { default: app } = await import('../src/app.js');

describe('REST API', () => {
  beforeEach(() => {
    registerUser.mockReset();
    loginUser.mockReset();
  });

  it('returns the standard health response without connecting to a database', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: { status: 'ok' },
    });
  });

  it('validates registration before calling the auth service', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'name' }),
        expect.objectContaining({ field: 'email' }),
        expect.objectContaining({ field: 'password' }),
      ]),
    );
    expect(registerUser).not.toHaveBeenCalled();
  });

  it('returns a created account and token from the registration route', async () => {
    const user = {
      _id: '507f1f77bcf86cd799439011',
      name: 'Demo Admin',
      email: 'admin@example.com',
      avatar: '',
    };
    registerUser.mockResolvedValue({ user, token: 'test.jwt.token' });

    const response = await request(app).post('/api/v1/auth/register').send({
      name: user.name,
      email: 'ADMIN@example.com',
      password: 'DevCollab123!',
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      data: { user, token: 'test.jwt.token' },
    });
    expect(registerUser).toHaveBeenCalledWith({
      name: user.name,
      email: 'admin@example.com',
      password: 'DevCollab123!',
    });
  });

  it('uses the same login error contract for invalid credentials', async () => {
    loginUser.mockRejectedValue(
      Object.assign(new Error('Invalid email or password'), { statusCode: 401 }),
    );

    const responses = await Promise.all(
      ['unknown@example.com', 'admin@example.com'].map((email) =>
        request(app)
          .post('/api/v1/auth/login')
          .send({ email, password: 'wrong-password1' }),
      ),
    );

    expect(responses.map((response) => response.status)).toEqual([401, 401]);
    expect(responses.map((response) => response.body.message)).toEqual([
      'Invalid email or password',
      'Invalid email or password',
    ]);
  });

  it('protects workspace, analytics, search, and upload endpoints', async () => {
    const routes = [
      '/api/v1/workspaces',
      '/api/v1/workspaces/507f1f77bcf86cd799439011/analytics',
      '/api/v1/workspaces/507f1f77bcf86cd799439011/search?q=task',
      '/api/v1/uploads/00000000-0000-0000-0000-000000000000.pdf',
    ];

    const responses = await Promise.all(routes.map((route) => request(app).get(route)));

    expect(responses.map((response) => response.status)).toEqual([401, 401, 401, 401]);
    expect(responses.every((response) => response.body.success === false)).toBe(true);
  });
});
