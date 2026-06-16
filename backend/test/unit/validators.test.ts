import { expect } from 'chai';
import { validateLogin, validateRegister } from '../../src/modules/auth/validators/auth.validators';
import { ValidationError } from '../../src/shared/errors/ValidationError';

describe('auth validators', () => {
  it('validateLogin accepts identifier + password', () => {
    const result = validateLogin({ identifier: 'bob', password: 'x' });
    expect(result.identifier).to.equal('bob');
    expect(result.password).to.equal('x');
  });

  it('validateLogin maps email/username to identifier', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'x' }).identifier).to.equal('a@b.co');
    expect(validateLogin({ username: 'alice', password: 'x' }).identifier).to.equal('alice');
  });

  it('validateLogin throws without an identifier', () => {
    expect(() => validateLogin({ password: 'x' })).to.throw(ValidationError);
  });

  it('validateRegister enforces the minimum password length', () => {
    expect(() => validateRegister({ username: 'bob', email: 'b@b.co', password: 'short' })).to.throw(ValidationError);
  });

  it('validateRegister accepts valid input and lowercases email', () => {
    const result = validateRegister({ username: 'bob', email: 'Bob@B.Co', password: 'longenough1' });
    expect(result.username).to.equal('bob');
    expect(result.email).to.equal('bob@b.co');
  });
});
