import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import request from 'supertest';
import app from '../app.js';

describe('backend application shell', () => {
  it('returns backend metadata from the root endpoint', async () => {
    const response = await request(app).get('/');

    assert.equal(response.status, 200);
    assert.equal(response.body.name, 'Portfolio Psychology Backend');
  });

  it('returns health data without starting the server', async () => {
    const response = await request(app).get('/health');

    assert.equal(response.status, 200);
    assert.ok(Object.hasOwn(response.body, 'status'));
    assert.ok(Object.hasOwn(response.body, 'database'));
  });
});
