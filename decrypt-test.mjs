// Sanity check: verify payload.json decrypts with the password
import { readFile } from 'node:fs/promises';
import { webcrypto as crypto } from 'node:crypto';

const password = process.argv[2];
if (!password) {
  console.error('Usage: node decrypt-test.mjs <password>');
  process.exit(1);
}

const enc = new TextEncoder();
const dec = new TextDecoder();
const payload = JSON.parse(await readFile('./payload.json', 'utf-8'));

const b64 = (b) => Uint8Array.from(Buffer.from(b, 'base64'));

const baseKey = await crypto.subtle.importKey(
  'raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']
);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt: b64(payload.salt), iterations: 250000, hash: 'SHA-256' },
  baseKey,
  { name: 'AES-GCM', length: 256 },
  false,
  ['decrypt']
);

try {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64(payload.iv) }, key, b64(payload.ciphertext)
  );
  const obj = JSON.parse(dec.decode(plain));
  console.log('✓ decrypt OK · title:', obj.meta.title);
  console.log('✓ venues:', obj.venues.list.length);
  console.log('✓ timeline items:', obj.timeline.items.length);
} catch (e) {
  console.error('✗ decrypt FAILED:', e.message);
  process.exit(1);
}
