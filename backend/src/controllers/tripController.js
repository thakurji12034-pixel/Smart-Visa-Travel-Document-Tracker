import Trip from '../models/Trip.js';
import Passport from '../models/Passport.js';
import DestinationRule from '../models/DestinationRule.js';
import { toUtcMidnight } from '../utils/dateUtils.js';
import {
  calculateCountryStayStats,
  calculateSchengenStay,
  evaluateTripPassportCompliance,
} from '../utils/stayCalculator.js';

export async function listTripsAndStats(req, res, next) {
  try {
    const refDate = req.query.refDate ? toUtcMidnight(req.query.refDate) || new Date() : new Date();
    const [trips, rules, passports] = await Promise.all([
      Trip.find({ user: req.user._id }).sort({ entryDate: -1 }).lean(),
      DestinationRule.find().lean(),
      Passport.find({ user: req.user._id }).sort({ expiryDate: -1 }).lean(),
    ]);

    const rulesByCode = Object.fromEntries(rules.map((r) => [r.countryCode.toUpperCase(), r]));
    const schengen = calculateSchengenStay(trips, refDate);
    const countryStats = calculateCountryStayStats(trips, rulesByCode, refDate);
    const uniqueCountries = new Set(trips.map((t) => t.countryCode.toUpperCase())).size;

    const latestPassport = passports[0];
    const enrichedTrips = trips.map((t) => {
      const entry = toUtcMidnight(t.entryDate);
      const exit = toUtcMidnight(t.exitDate);
      const durationDays = entry && exit ? Math.round((exit - entry) / 86400000) + 1 : 0;
      const rule = rulesByCode[(t.countryCode || '').toUpperCase()];
      const compliance =
        t.isPlanned && latestPassport && rule
          ? evaluateTripPassportCompliance({ trip: t, passport: latestPassport, rule })
          : { compliant: true, reason: '' };
      return { ...t, durationDays, compliance };
    });

    return res.json({
      success: true,
      trips: enrichedTrips,
      stats: {
        totalTrips: trips.length,
        countriesVisited: uniqueCountries,
        schengen,
        countryStats,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createTrip(req, res, next) {
  try {
    const { countryCode, countryName, isSchengen, entryDate, exitDate, purpose, visaUsedId, visaUsedLabel, isPlanned, notes } = req.body;
    const entry = toUtcMidnight(entryDate);
    const exit = toUtcMidnight(exitDate);
    if (!entry || !exit || exit < entry) {
      return res.status(400).json({ success: false, message: 'Exit date must be on or after entry date' });
    }

    const rule = await DestinationRule.findOne({ countryCode: countryCode.toUpperCase() }).lean();
    const trip = await Trip.create({
      user: req.user._id,
      countryCode: countryCode.toUpperCase(),
      countryName: countryName || rule?.countryName || countryCode,
      isSchengen: isSchengen !== undefined ? Boolean(isSchengen) : Boolean(rule?.isSchengen),
      entryDate: entry,
      exitDate: exit,
      purpose: purpose || 'Tourism',
      visaUsedId: visaUsedId || null,
      visaUsedLabel: visaUsedLabel || '',
      isPlanned: Boolean(isPlanned),
      notes: notes || '',
    });

    return res.status(201).json({ success: true, trip });
  } catch (err) {
    next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const trip = await Trip.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });
    return res.json({ success: true, message: 'Trip deleted' });
  } catch (err) {
    next(err);
  }
}
