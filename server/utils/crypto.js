import crypto from 'node:crypto';
import { onlyDigits } from './formatters.js';

const DEV_FALLBACK_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

function getEncryptionKeyBuffer() {
  const raw = process.env.DATA_ENCRYPTION_KEY;
  if (!raw) {
    if (process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production') {
      throw new Error('DATA_ENCRYPTION_KEY obrigatória em produção.');
    }
    return Buffer.from(DEV_FALLBACK_KEY, 'hex');
  }
  const clean = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(clean)) {
    return Buffer.from(clean, 'hex');
  }
  return crypto.createHash('sha256').update(clean).digest();
}

export function validateCPF(cpfRaw) {
  const cpf = onlyDigits(cpfRaw);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(cpf[i]) * (10 - i);
  }
  let rem = (sum * 10) % 11;
  if (rem === 10 || rem === 11) rem = 0;
  if (rem !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(cpf[i]) * (11 - i);
  }
  rem = (sum * 10) % 11;
  if (rem === 10 || rem === 11) rem = 0;
  return rem === Number(cpf[10]);
}

export function formatCPFMasked(cpfRaw) {
  const d = onlyDigits(cpfRaw);
  if (d.length !== 11) return '***.***.***-**';
  return `***.***.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function hashSensitive(value) {
  const key = getEncryptionKeyBuffer();
  return crypto.createHmac('sha256', key).update(String(value || '')).digest('hex');
}

export function encryptSensitive(plaintext) {
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext || ''), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSensitive(ciphertext) {
  if (!ciphertext || !String(ciphertext).includes(':')) return '';
  const [ivHex, tagHex, dataHex] = String(ciphertext).split(':');
  const key = getEncryptionKeyBuffer();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}
