import { expect } from 'chai';
import type { Request, Response } from 'express';
import { requireRole, requireFeature } from '../../src/shared/middlewares/authorize';
import { AuthorizationError } from '../../src/shared/errors/AuthorizationError';
import { AuthenticationError } from '../../src/shared/errors/AuthenticationError';
import type { AuthContext } from '../../src/shared/types/AuthContext';

/** Invoke a middleware synchronously and capture the value passed to next(). */
function run(mw: ReturnType<typeof requireRole>, req: Partial<Request>): unknown {
  let captured: unknown;
  mw(req as Request, {} as Response, (err?: unknown) => {
    captured = err;
  });
  return captured;
}

function reqWith(over: Partial<AuthContext>): Partial<Request> {
  return {
    auth: {
      userId: 'u1',
      username: 'bob',
      organizationId: 'o1',
      roles: [],
      features: [],
      sessionId: 's1',
      jti: 'j1',
      ...over,
    },
  };
}

describe('authorize middleware', () => {
  it('requireRole allows when a required role is held', () => {
    expect(run(requireRole('USER'), reqWith({ roles: ['USER'] }))).to.equal(undefined);
  });

  it('requireRole denies (403 AuthorizationError) when role missing', () => {
    const err = run(requireRole('SUPER_ADMIN'), reqWith({ roles: ['USER'] }));
    expect(err).to.be.instanceOf(AuthorizationError);
  });

  it('requireFeature allows only when ALL features present', () => {
    expect(run(requireFeature('A', 'B'), reqWith({ features: ['A', 'B'] }))).to.equal(undefined);
  });

  it('requireFeature denies when any feature is missing', () => {
    const err = run(requireFeature('A', 'B'), reqWith({ features: ['A'] }));
    expect(err).to.be.instanceOf(AuthorizationError);
  });

  it('throws AuthenticationError (401) when unauthenticated', () => {
    const err = run(requireRole('USER'), {});
    expect(err).to.be.instanceOf(AuthenticationError);
  });
});
