// Encrypts two-factor secrets at rest (AES-256-GCM). The key comes from TWOFA_ENC_KEY (64 hex characters).
// Without a key, secrets stay as they are, so the server still starts; sealed secrets need the key to open.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const PREFIX = 'enc:v1:';
export const isSealed = (s) => String(s || '').startsWith(PREFIX);

function keyFromEnv() {
  const raw = process.env.TWOFA_ENC_KEY || '';
  return /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, 'hex') : null;
}

export function sealSecret(plain, key = keyFromEnv()) {
  if (!key) return plain;
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return PREFIX + Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64');
}

export function openSecret(stored, key = keyFromEnv()) {
  if (!isSealed(stored)) return stored;
  if (!key) throw new Error('two_factor_key_missing');
  const buf = Buffer.from(stored.slice(PREFIX.length), 'base64');
  const d = createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8');
}
