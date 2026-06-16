import { expect } from 'chai';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/database/prismaClient';

/**
 * End-to-end auth flow against the real app + database. Self-skips when the DB
 * is unreachable or the bootstrap admin (aditya) has not been seeded, so
 * `npm test` stays green in a DB-less environment.
 *
 * Requires: docker compose up -d && npm run migrate:deploy && npm run db:seed
 */
describe('Auth API (integration)', function () {
  this.timeout(20000);
  const app = createApp();
  let ready = false;

  before(async () => {
    try {
      const admin = await prisma.user.findFirst({ where: { username: 'aditya', deletedAt: null } });
      ready = Boolean(admin);
    } catch {
      ready = false;
    }
  });

  beforeEach(function () {
    if (!ready) this.skip();
  });

  after(async () => {
    await prisma.$disconnect().catch(() => undefined);
  });

  it('rejects an unauthenticated protected route with 401', async () => {
    await request(app).get('/api/v1/users/me').expect(401);
  });

  it('rejects bad credentials with 401', async () => {
    await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'aditya', password: 'definitely-wrong' })
      .expect(401);
  });

  it('logs in the seeded admin and returns a Bearer token pair', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'aditya', password: 'aditya' })
      .expect(200);

    expect(res.body.success).to.equal(true);
    expect(res.body.data.tokens.tokenType).to.equal('Bearer');
    expect(res.body.data.tokens.accessToken).to.be.a('string');
    expect(res.body.data.tokens.refreshToken).to.be.a('string');
  });

  it('accesses a protected route with the access token', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'aditya', password: 'aditya' });
    const token = login.body.data.tokens.accessToken;

    const me = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(me.body.data.username).to.equal('aditya');
  });

  it('allows the admin (SUPER_ADMIN) to list users', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'aditya', password: 'aditya' });
    const token = login.body.data.tokens.accessToken;

    await request(app).get('/api/v1/users').set('Authorization', `Bearer ${token}`).expect(200);
  });
});
