import request from 'supertest';
import app from '../app.js';

describe('backend application shell', () => {
  it('returns backend metadata from the root endpoint', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Portfolio Psychology Backend');
  });

  it('returns health data without starting the server', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status');
    expect(response.body).toHaveProperty('database');
  });
});
