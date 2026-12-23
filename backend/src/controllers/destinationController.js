import PDFDocument from 'pdfkit';
import DestinationRule from '../models/DestinationRule.js';

export async function listDestinations(req, res, next) {
  try {
    const { region, search, schengen } = req.query;
    const filter = {};
    if (region && region !== 'All') filter.region = region;
    if (schengen === 'true') filter.isSchengen = true;
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ countryName: rx }, { countryCode: rx }, { visaRequirementSummary: rx }];
    }
    const destinations = await DestinationRule.find(filter).sort({ countryName: 1 }).lean();
    return res.json({ success: true, destinations });
  } catch (err) {
    next(err);
  }
}

export async function getDestinationByCode(req, res, next) {
  try {
    const rule = await DestinationRule.findOne({ countryCode: req.params.code.toUpperCase() }).lean();
    if (!rule) return res.status(404).json({ success: false, message: 'Destination rule not found' });
    return res.json({ success: true, destination: rule });
  } catch (err) {
    next(err);
  }
}

export async function downloadDestinationChecklistPdf(req, res, next) {
  try {
    const rule = await DestinationRule.findOne({ countryCode: req.params.code.toUpperCase() }).lean();
    if (!rule) return res.status(404).json({ success: false, message: 'Destination rule not found' });

    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => {
      const pdfBuf = Buffer.concat(chunks);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Checklist_${rule.countryCode}_${rule.countryName.replace(/\s+/g, '_')}.pdf"`
      );
      res.send(pdfBuf);
    });

    // Header Band
    doc.rect(0, 0, doc.page.width, 92).fill('#0f172a');
    doc.fillColor('#2dd4bf').fontSize(11).font('Helvetica-Bold').text('SMART VISA & TRAVEL DOCUMENT TRACKER', 48, 26);
    doc.fillColor('#ffffff').fontSize(20).text(`${rule.countryName} (${rule.countryCode}) — Entry Checklist`, 48, 46);

    doc.fillColor('#0f172a').fontSize(11).font('Helvetica').moveDown(3);
    const yStart = 118;
    doc.font('Helvetica-Bold').fontSize(13).text('Official Entry & Compliance Rules', 48, yStart);
    doc.font('Helvetica').fontSize(10.5);

    const rows = [
      `Region: ${rule.region}${rule.isSchengen ? ' (Schengen Area — 90/180 Rolling Rule Applies)' : ''}`,
      `Passport Validity Rule: Minimum ${rule.minPassportValidityMonths} month(s) (${rule.minPassportValidityDays} days) — ${rule.minPassportValidityRuleType.replace(/_/g, ' ')}`,
      `Blank Passport Pages Required: ${rule.blankPagesRequired} blank page(s)`,
      rule.maxPassportAgeYears ? `Maximum Passport Issue Age: Less than ${rule.maxPassportAgeYears} years old upon entry` : null,
      `Maximum Short Stay: ${rule.maxStayDays} days per ${rule.stayWindowDays}-day window`,
      `Visa Overview: ${rule.visaRequirementSummary}`,
      `Yellow Fever (ICVP): ${rule.yellowFeverRule}`,
      `Travel Insurance: ${rule.travelInsuranceRecommended ? 'Recommended / Required for visa' : 'Optional'}${rule.insuranceMinimumEur ? ` (Minimum EUR ${rule.insuranceMinimumEur.toLocaleString()} medical cover)` : ''}`,
    ].filter(Boolean);

    let y = yStart + 24;
    for (const line of rows) {
      doc.text(`• ${line}`, 54, y, { width: doc.page.width - 108 });
      y = doc.y + 6;
    }

    doc.moveDown(0.8);
    doc.font('Helvetica-Bold').fontSize(13).text('Pre-Departure Document Checklist', 48, doc.y + 8);
    doc.font('Helvetica').fontSize(10.5);
    let cy = doc.y + 8;
    for (const item of rule.checklistItems || []) {
      doc.rect(52, cy + 2, 10, 10).stroke('#0d9488');
      doc.text(item, 70, cy, { width: doc.page.width - 124 });
      cy = doc.y + 8;
    }

    doc.fontSize(9).fillColor('#475569').text(
      `Source: ${rule.sourceName} (${rule.sourceUrl}) | Verified: ${rule.lastVerifiedDate}. Always verify final carrier & embassy updates prior to departure.`,
      48,
      doc.page.height - 70,
      { width: doc.page.width - 96 }
    );

    doc.end();
  } catch (err) {
    next(err);
  }
}
