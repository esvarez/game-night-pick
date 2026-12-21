import { describe, expect, it } from '@jest/globals';

import { ulid } from './ulid';

describe('ulid', () => {
  it('encodes the time in the first 10 characters', () => {
    expect(ulid(1469918176385, () => 0)).toBe('01ARYZ6S410000000000000000');
  });

  it('sorts by creation time', () => {
    const ids = [ulid(3000), ulid(1000), ulid(2000)];

    expect([...ids].sort()).toEqual([ids[1], ids[2], ids[0]]);
  });

  it('uses only Crockford base32 characters', () => {
    expect(ulid()).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });

  it('rejects a time that does not fit in 48 bits', () => {
    expect(() => ulid(-1)).toThrow(RangeError);
    expect(() => ulid(2 ** 48)).toThrow(RangeError);
  });
});
