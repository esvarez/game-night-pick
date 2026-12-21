const ENCODING = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const TIME_LENGTH = 10;
const RANDOM_LENGTH = 16;

/**
 * Creates a [ULID](https://github.com/ulid/spec): 10 characters of time in
 * milliseconds, then 16 random characters, so ids sort by creation time.
 */
export function ulid(now: number = Date.now(), random: () => number = Math.random): string {
  if (!Number.isInteger(now) || now < 0 || now > 2 ** 48 - 1) {
    throw new RangeError(`ULID time must be a 48-bit integer, got ${String(now)}`);
  }

  let time = '';
  let rest = now;
  for (let i = 0; i < TIME_LENGTH; i++) {
    time = ENCODING.charAt(rest % 32) + time;
    rest = Math.floor(rest / 32);
  }

  let randomPart = '';
  for (let i = 0; i < RANDOM_LENGTH; i++) {
    randomPart += ENCODING.charAt(Math.floor(random() * 32));
  }
  return time + randomPart;
}
