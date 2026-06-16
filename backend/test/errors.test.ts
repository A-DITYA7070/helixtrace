import { expect } from 'chai';
import { ValidationError } from '../src/shared/errors/ValidationError';
import { NotFoundError } from '../src/shared/errors/NotFoundError';
import { AppError } from '../src/shared/errors/AppError';
import { HTTP_STATUS } from '../src/shared/constants/HTTP_STATUS';
import { ErrorCodes } from '../src/shared/errors/ErrorCodes';

describe('Error framework', () => {
  it('ValidationError carries the right code and status', () => {
    const err = new ValidationError('email is required', { metadata: { field: 'email' } });
    expect(err).to.be.instanceOf(AppError);
    expect(err).to.be.instanceOf(Error);
    expect(err.errorCode).to.equal(ErrorCodes.VALIDATION_ERROR);
    expect(err.httpStatus).to.equal(HTTP_STATUS.BAD_REQUEST);
    expect(err.metadata).to.deep.equal({ field: 'email' });
    expect(err.name).to.equal('ValidationError');
  });

  it('preserves the root cause', () => {
    const root = new Error('db down');
    const err = new NotFoundError('user 42 not found', { cause: root });
    expect(err.cause).to.equal(root);
    expect(err.httpStatus).to.equal(HTTP_STATUS.NOT_FOUND);
  });

  it('allows a user-facing message override', () => {
    const err = new ValidationError('internal detail', { userMessage: 'Please check your input.' });
    expect(err.userMessage).to.equal('Please check your input.');
    expect(err.internalMessage).to.equal('internal detail');
  });
});
