import { addUtcDays, diffDaysUTC, toUtcMidnight } from './dateUtils.js';

/**
 * Computes EU Schengen 90/180 rolling window days accurately.
 * Both entry and exit days count inclusive. Overlapping trips are merged so no calendar day counts twice.
 */
export function calculateSchengenStay(trips = [], refDate = new Date()) {
  const refDay = toUtcMidnight(refDate);
  const windowStart = addUtcDays(refDay, -179); // 180-day window inclusive of refDay

  const intervals = [];
  for (const t of trips) {
    if (!t.isSchengen) continue;
    const e = toUtcMidnight(t.entryDate);
    const x = toUtcMidnight(t.exitDate);
    if (!e || !x || x < windowStart || e > refDay) continue;
    const clampedStart = e < windowStart ? windowStart : e;
    const clampedEnd = x > refDay ? refDay : x;
    if (clampedEnd >= clampedStart) {
      intervals.push([clampedStart.getTime(), clampedEnd.getTime()]);
    }
  }

  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const iv of intervals) {
    if (!merged.length || iv[0] > merged[merged.length - 1][1] + 86400000) {
      merged.push([...iv]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], iv[1]);
    }
  }

  let usedDays = 0;
  for (const [s, e] of merged) {
    usedDays += Math.round((e - s) / 86400000) + 1;
  }

  const limitDays = 90;
  const remainingDays = Math.max(0, limitDays - usedDays);
  const overstayDays = Math.max(0, usedDays - limitDays);
  return {
    windowStart: windowStart.toISOString().slice(0, 10),
    windowEnd: refDay.toISOString().slice(0, 10),
    usedDays,
    limitDays,
    remainingDays,
    overstayDays,
    approachingLimit: usedDays >= 72 && usedDays <= 90,
    exceeded: usedDays > 90,
  };
}

/**
 * Summarizes cumulative days spent per country and warns if total stay in a country
 * approaches (>= 80%) or exceeds its rule maxStayDays within its stay window.
 */
export function calculateCountryStayStats(trips = [], rulesByCode = {}, refDate = new Date()) {
  const byCountry = {};
  for (const t of trips) {
    const code = (t.countryCode || '').toUpperCase();
    const entry = toUtcMidnight(t.entryDate);
    const exit = toUtcMidnight(t.exitDate);
    if (!code || !entry || !exit || exit < entry) continue;

    const days = Math.round((exit.getTime() - entry.getTime()) / 86400000) + 1;
    if (!byCountry[code]) {
      const rule = rulesByCode[code];
      byCountry[code] = {
        countryCode: code,
        countryName: t.countryName || rule?.countryName || code,
        isSchengen: Boolean(t.isSchengen || rule?.isSchengen),
        tripCount: 0,
        totalDaysAllTime: 0,
        recentWindowDays: 0,
        maxStayDays: rule?.maxStayDays || 90,
        stayWindowDays: rule?.stayWindowDays || 180,
      };
    }

    byCountry[code].tripCount += 1;
    byCountry[code].totalDaysAllTime += days;

    // Count days overlapping [refDate - (stayWindowDays - 1), refDate]
    const winStart = addUtcDays(refDate, -(byCountry[code].stayWindowDays - 1));
    const refDay = toUtcMidnight(refDate);
    if (exit >= winStart && entry <= refDay) {
      const s = entry < winStart ? winStart : entry;
      const e = exit > refDay ? refDay : exit;
      if (e >= s) {
        byCountry[code].recentWindowDays += Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
      }
    }
  }

  return Object.values(byCountry)
    .map((c) => {
      const pct = c.maxStayDays > 0 ? Math.round((c.recentWindowDays / c.maxStayDays) * 100) : 0;
      return {
        ...c,
        utilizationPct: pct,
        approachingLimit: c.recentWindowDays >= Math.floor(c.maxStayDays * 0.8) && c.recentWindowDays <= c.maxStayDays,
        exceeded: c.recentWindowDays > c.maxStayDays,
      };
    })
    .sort((a, b) => b.totalDaysAllTime - a.totalDaysAllTime);
}

/**
 * Evaluates whether a planned upcoming trip complies with destination passport validity rules.
 */
export function evaluateTripPassportCompliance({ trip, passport, rule }) {
  if (!trip || !passport || !rule) return { compliant: true, reason: '' };
  const expiry = toUtcMidnight(passport.expiryDate);
  const entry = toUtcMidnight(trip.entryDate);
  const exit = toUtcMidnight(trip.exitDate);
  if (!expiry || !entry || !exit) return { compliant: true, reason: '' };

  let requiredUntil = exit;
  if (rule.minPassportValidityRuleType === 'after_arrival') {
    requiredUntil = addUtcDays(entry, rule.minPassportValidityDays || (rule.minPassportValidityMonths || 0) * 30);
  } else if (rule.minPassportValidityRuleType === 'after_departure') {
    requiredUntil = addUtcDays(exit, rule.minPassportValidityDays || (rule.minPassportValidityMonths || 0) * 30);
  }

  if (expiry < requiredUntil) {
    const gapDays = Math.abs(diffDaysUTC(expiry, requiredUntil) || 0);
    return {
      compliant: false,
      requiredUntil: requiredUntil.toISOString().slice(0, 10),
      reason: `Passport expires ${expiry.toISOString().slice(0, 10)}, which is ${gapDays} day(s) short of ${rule.countryName}'s required validity until ${requiredUntil.toISOString().slice(0, 10)} (${rule.sourceName}).`,
    };
  }

  if (rule.maxPassportAgeYears) {
    const issue = toUtcMidnight(passport.issueDate);
    if (issue) {
      const ageDays = diffDaysUTC(entry, issue);
      if (ageDays !== null && ageDays >= rule.maxPassportAgeYears * 365) {
        return {
          compliant: false,
          requiredUntil: requiredUntil.toISOString().slice(0, 10),
          reason: `Passport issued ${issue.toISOString().slice(0, 10)} will be over ${rule.maxPassportAgeYears} years old on entry to ${rule.countryName}.`,
        };
      }
    }
  }

  return { compliant: true, requiredUntil: requiredUntil.toISOString().slice(0, 10), reason: '' };
}
