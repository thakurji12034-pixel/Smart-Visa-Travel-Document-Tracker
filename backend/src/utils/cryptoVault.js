import crypto from 'node:crypto';

function getKey() {
  const raw = process.env.DATA_ENCRYPTION_KEY || '';
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  if (raw.length >= 16) {
    return crypto.createHash('sha256').update(raw).digest();
  }
  if (process.env.NODE_ENV === 'test') {
    return crypto.createHash('sha256').update('smart-visa-test-encryption-key-2026').digest();
  }
  throw new Error('DATA_ENCRYPTION_KEY must be set (64 hex chars recommended)');
}

export function getLast3(value = '') {
  const cleaned = String(value || '').trim();
  if (cleaned.length <= 3) return cleaned;
  return cleaned.slice(-3);
}

export function maskSecret(last3 = '') {
  if (!last3) return '••••';
  return `••••${last3}`;
}

export function encryptText(plainText) {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    cipherText: encrypted.toString('hex'),
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
}

export function decryptText(payload) {
  if (!payload || !payload.cipherText || !payload.iv || !payload.authTag) return '';
  const key = getKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(payload.iv, 'hex'));
  decipher.setAuthTag(Buffer.from(payload.authTag, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payload.cipherText, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function encryptBuffer(plainBuffer) {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
}

export function decryptBuffer({ encryptedData, iv, authTag }) {
  const key = getKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'hex'));
  decipher.setAuthTag(Buffer.from(authTag, 'hex'));
  return Buffer.concat([decipher.update(encryptedData), decipher.final()]);
}
