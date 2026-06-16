import { expect } from 'chai';
import { hashPassword, verifyPassword } from '../../src/shared/libraries/password';

describe('password (argon2id)', () => {
  it('hashes and verifies a correct password', async () => {
    const hash = await hashPassword('s3cret-pass');
    expect(hash).to.match(/^\$argon2id\$/);
    expect(await verifyPassword(hash, 's3cret-pass')).to.equal(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await hashPassword('s3cret-pass');
    expect(await verifyPassword(hash, 'wrong')).to.equal(false);
  });

  it('returns false (never throws) for a malformed hash', async () => {
    expect(await verifyPassword('not-a-real-hash', 'x')).to.equal(false);
  });
});
