// Node script — encrypts content.json into payload.json
// Usage: node encrypt.mjs fortal
import { readFile, writeFile } from 'node:fs/promises';
import { webcrypto as crypto } from 'node:crypto';

const password = process.argv[2];
if (!password) {
  console.error('Usage: node encrypt.mjs <password>');
  process.exit(1);
}

const enc = new TextEncoder();
const plain = await readFile('./content.json', 'utf-8');

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));

const baseKey = await crypto.subtle.importKey(
  'raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']
);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
  baseKey,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt']
);

const ciphertext = await crypto.subtle.encrypt(
  { name: 'AES-GCM', iv },
  key,
  enc.encode(plain)
);

const b64 = (u8) => Buffer.from(u8).toString('base64');

const payload = {
  v: 1,
  alg: 'AES-GCM',
  kdf: 'PBKDF2-SHA256-250000',
  salt: b64(salt),
  iv: b64(iv),
  ciphertext: b64(new Uint8Array(ciphertext)),
};

await writeFile('./payload.json', JSON.stringify(payload, null, 2));
console.log('payload.json written');
console.log('size:', JSON.stringify(payload).length, 'bytes');
