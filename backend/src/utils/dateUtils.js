export function toUtcMidnight(input) {
  if (!input) return null;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    const [y, m, d] = input.slice(0, 10).split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
  }
  const dt = new Date(input);
  if (Number.isNaN(dt.getTime())) return null;
  return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), 0, 0, 0, 0));
}

export function addUtcMonths(dateInput, months) {
  const dt = toUtcMidnight(dateInput);
  if (!dt) return null;
  return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + months, dt.getUTCDate(), 0, 0, 0, 0));
}

export function addUtcDays(dateInput, days) {
  const dt = toUtcMidnight(dateInput);
  if (!dt) return null;
  return new Date(dt.getTime() + days * 86400000);
}

export function diffDaysUTC(targetDate, refDate = new Date()) {
  const target = toUtcMidnight(targetDate);
  const ref = toUtcMidnight(refDate);
  if (!target || !ref) return null;
  return Math.round((target.getTime() - ref.getTime()) / 86400000);
}

export function getDocumentStatus(expiryDate, refDate = new Date(), warningDays = 90) {
  if (!expiryDate) return 'valid';
  const days = diffDaysUTC(expiryDate, refDate);
  if (days === null) return 'valid';
  if (days < 0) return 'expired';
  if (days <= warningDays) return 'expiring_soon';
  return 'valid';
}
