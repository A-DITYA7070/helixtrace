import { expect } from 'chai';
import { signAccessToken, verifyAccessToken } from '../../src/shared/libraries/jwt';

const claims = {
  sub: 'user-1',
  sid: 'session-1',
  username: 'bob',
  organizationId: 'org-1',
  roles: ['USER'],
  features: ['SCAN_VIEW', 'VULN_VIEW'],
};

describe('jwt access token', () => {
  it('signs and verifies a roundtrip, preserving roles + features', () => {
    const { token, expiresInSeconds } = signAccessToken(claims);
    expect(token).to.be.a('string');
    expect(expiresInSeconds).to.be.a('number');

    const verified = verifyAccessToken(token);
    expect(verified.sub).to.equal('user-1');
    expect(verified.sid).to.equal('session-1');
    expect(verified.roles).to.deep.equal(['USER']);
    expect(verified.features).to.include('VULN_VIEW');
    expect(verified.jti).to.be.a('string');
  });

  it('rejects a tampered token', () => {
    const { token } = signAccessToken(claims);
    expect(() => verifyAccessToken(`${token}tampered`)).to.throw();
  });
});
