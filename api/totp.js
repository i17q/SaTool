// RFC 6238 time-based one-time passwords (Google Authenticator compatible).
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const newSecret = () => {
  const buf = randomBytes(20); let bits = 0; let val = 0; let out = '';
  for (const b of buf) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  return out;
};
const decode = (s) => {
  let bits = 0; let val = 0; const out = [];
  for (const ch of s.toUpperCase().replace(/=+$/, '')) { const i = B32.indexOf(ch); if (i < 0) continue; val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
};
export const codeAt = (secret, counter, digits = 6) => {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac('sha1', decode(secret)).update(msg).digest(); const o = h[19] & 15;
  const n = (((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 10 ** digits;
  return String(n).padStart(digits, '0');
};
// returns the matched time-step (so it can be stored and never accepted twice) or 0
export const verify = (secret, code, lastStep = 0, now = Date.now()) => {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return 0;
  const step = Math.floor(now / 30000);
  for (const d of [0, -1, 1]) {
    const c = step + d;
    if (c > lastStep && timingSafeEqual(Buffer.from(codeAt(secret, c)), Buffer.from(code))) return c;
  }
  return 0;
};
export const otpauth = (secret, account) => `otpauth://totp/SaTool:${encodeURIComponent(account)}?secret=${secret}&issuer=SaTool`;
