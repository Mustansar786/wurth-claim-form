const express = require('express');
const Claim = require('../models/Claim');
const {
  authRequired,
  attachUser,
  requireRoles,
} = require('../middleware/auth');
const {
  normalizeLineItems,
  sumAed,
  makeReferenceNo,
  getCurrentRates,
} = require('../utils/fx');
const { buildClaimPdf } = require('../utils/pdfClaim');
const { buildClaimsWorkbook } = require('../utils/excelExport');
const lookups = require('../constants/lookups');

const router = express.Router();

function isEditable(claim) {
  return claim.status === 'draft' || claim.status === 'reopened';
}

router.get('/lookups', authRequired, async (_req, res, next) => {
  try {
    const { rates, updatedAt } = await getCurrentRates();
    res.json({
      CATEGORIES: lookups.CATEGORIES,
      EVENT_PURPOSES: lookups.EVENT_PURPOSES,
      COST_TYPES: lookups.COST_TYPES,
      PILLARS: lookups.PILLARS,
      CURRENCIES: lookups.CURRENCIES,
      FX_RATES_TO_AED: rates,
      fxUpdatedAt: updatedAt,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/fx-rates', authRequired, async (_req, res, next) => {
  try {
    const { rates, baseCurrency, updatedAt } = await getCurrentRates();
    res.json({ rates, base: baseCurrency, asOf: updatedAt });
  } catch (err) {
    next(err);
  }
});

/** Claimant's own claims */
router.get('/mine', authRequired, attachUser, async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id })
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ claims });
  } catch (err) {
    next(err);
  }
});

/** Finance queue */
router.get(
  '/finance',
  authRequired,
  attachUser,
  requireRoles('finance', 'approver'),
  async (req, res, next) => {
    try {
      const status = req.query.status;
      const filter = { status: { $ne: 'draft' } };
      if (status) filter.status = status;
      const claims = await Claim.find(filter).sort({ submittedAt: -1 }).lean();
      res.json({ claims });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/export/excel',
  authRequired,
  attachUser,
  requireRoles('finance', 'approver'),
  async (req, res, next) => {
    try {
      const claims = await Claim.find({ status: { $ne: 'draft' } })
        .sort({ submittedAt: -1 })
        .lean();
      const wb = await buildClaimsWorkbook(claims);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="wps-claims-export.xlsx"');
      await wb.xlsx.write(res);
      res.end();
    } catch (err) {
      next(err);
    }
  }
);

router.get('/:id', authRequired, attachUser, async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id).lean();
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    const isOwner = String(claim.claimant) === String(req.user._id);
    const isFinance = ['finance', 'approver'].includes(req.user.role);
    if (!isOwner && !isFinance) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    return res.json({ claim });
  } catch (err) {
    return next(err);
  }
});

router.post('/', authRequired, attachUser, async (req, res, next) => {
  try {
    const { rates } = await getCurrentRates();
    const lineItems = normalizeLineItems(req.body.lineItems || [], rates);
    const claim = await Claim.create({
      claimant: req.user._id,
      claimDate: req.body.claimDate || new Date().toISOString().slice(0, 7),
      status: 'draft',
      lineItems,
      claimAttachments: req.body.claimAttachments || [],
      totals: { aedTotal: sumAed(lineItems) },
      auditLog: [{ action: 'created', by: req.user._id }],
    });
    res.status(201).json({ claim });
  } catch (err) {
    next(err);
  }
});

/** Autosave / update draft */
router.put('/:id', authRequired, attachUser, async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    if (String(claim.claimant) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    if (!isEditable(claim)) {
      return res.status(409).json({
        message: 'Submitted claims are immutable. Ask Finance to reopen, or create a new version.',
      });
    }

    const { rates } = await getCurrentRates();
    if (req.body.claimDate != null) claim.claimDate = req.body.claimDate;
    if (req.body.lineItems) {
      claim.lineItems = normalizeLineItems(req.body.lineItems, rates);
      claim.totals = { aedTotal: sumAed(claim.lineItems) };
    }
    if (req.body.claimAttachments) claim.claimAttachments = req.body.claimAttachments;

    claim.auditLog.push({ action: 'autosaved', by: req.user._id });
    await claim.save();
    return res.json({ claim });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/submit', authRequired, attachUser, async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    if (String(claim.claimant) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    if (!isEditable(claim)) {
      return res.status(409).json({ message: 'Claim already submitted' });
    }
    if (!claim.lineItems.length) {
      return res.status(400).json({ message: 'Add at least one expense line before submitting' });
    }

    // Snapshot current Settings FX onto each line for audit
    const { rates } = await getCurrentRates();
    claim.lineItems = normalizeLineItems(claim.lineItems, rates);
    claim.totals = { aedTotal: sumAed(claim.lineItems) };
    claim.referenceNo = claim.referenceNo || makeReferenceNo();
    claim.status = 'submitted';
    claim.submittedAt = new Date();
    claim.claimantSnapshot = {
      fullName: req.user.fullName,
      email: req.user.email,
      employeeAccountNo: req.user.employeeAccountNo,
    };
    claim.bankSnapshot = { ...req.user.bank.toObject?.() || req.user.bank };
    claim.auditLog.push({
      action: 'submitted',
      by: req.user._id,
      meta: {
        aedTotal: claim.totals.aedTotal,
        fxRatesApplied: rates,
        forwardedTo: process.env.FINANCE_EMAIL || 'finance@wps-gulf.com',
      },
    });
    await claim.save();

    // Prototype: email forwarding simulated in response/meta
    res.json({
      claim,
      confirmation: {
        referenceNo: claim.referenceNo,
        message: 'Claim submitted. Finance has been notified (prototype: in-app queue + simulated email).',
        emailToClaimant: req.user.email,
        emailToFinance: process.env.FINANCE_EMAIL || 'finance@wps-gulf.com',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  authRequired,
  attachUser,
  requireRoles('finance', 'approver'),
  async (req, res, next) => {
    try {
      const { status, financeNotes } = req.body;
      const allowed = ['under_review', 'approved', 'rejected', 'reopened'];
      if (!allowed.includes(status)) {
        return res.status(400).json({ message: `Status must be one of: ${allowed.join(', ')}` });
      }
      const claim = await Claim.findById(req.params.id);
      if (!claim) return res.status(404).json({ message: 'Claim not found' });
      if (claim.status === 'draft') {
        return res.status(400).json({ message: 'Cannot change status of a draft' });
      }
      claim.status = status;
      if (financeNotes != null) claim.financeNotes = financeNotes;
      if (status === 'reopened') {
        claim.version += 1;
      }
      claim.auditLog.push({
        action: `status:${status}`,
        by: req.user._id,
        meta: { notes: financeNotes },
      });
      await claim.save();
      return res.json({ claim });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:id/pdf', authRequired, attachUser, async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id).lean();
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    const isOwner = String(claim.claimant) === String(req.user._id);
    const isFinance = ['finance', 'approver'].includes(req.user.role);
    if (!isOwner && !isFinance) return res.status(403).json({ message: 'Not allowed' });
    buildClaimPdf(claim, res);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
