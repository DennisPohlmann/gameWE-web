// The log secret of a game server (hlstats_Servers.log_secret, sv_logsecret).
// The Source engine reads sv_logsecret as a number (a value that is not one,
// or 0, sends no secret), so the collector accepts only 1..2147483647 without
// leading zeros; the web admin checks the same.

export const LOG_SECRET_MAX = 2147483647;

// A Counter-Strike 2 server has a log token in the same column instead: the last
// segment of its log URL, the same rule as the collector's logparse.CheckToken.
export function isLogToken(s: string): boolean {
  return /^[A-Za-z0-9_-]{16,64}$/.test(s);
}

export function isLogSecret(s: string): boolean {
  return /^[1-9][0-9]{0,9}$/.test(s) && Number(s) <= LOG_SECRET_MAX;
}

// A random sv_logsecret, 1 to LOG_SECRET_MAX (2^31 - 1) without modulo bias:
// the top 31 bits of a random number, 0 drawn again.
export function newLogSecret(): number {
  let n = 0;
  while (n === 0) n = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
  return n;
}
