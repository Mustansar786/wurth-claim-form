const express = require('express');
const FxSettings = require('../models/FxSettings');
const { CURRENCIES, DEFAULT_FX_RATES_TO_AED } = require('../constants/lookups');
const { authRequired, attachUser, requireRoles } = require('../middleware/auth');

const router = express.Router();

/** Anyone signed in can read current rates (claim form uses these). */
router.get('/fx-rates', authRequired, async (_req, res, next) => {
  try {
    const data = await FxSettings.getRates();
    res.json({
      rates: data.rates,
      base: data.baseCurrency,
      updatedAt: data.updatedAt,
      currencies: CURRENCIES,
    });
  } catch (err) {
    next(err);
  }
});

/** Finance / Approver can update exchange rates against AED. */
router.put(
  '/fx-rates',
  authRequired,
  attachUser,
  requireRoles('finance', 'approver'),
  async (req, res, next) => {
    try {
      const incoming = req.body?.rates;
      if (!incoming || typeof incoming !== 'object') {
        return res.status(400).json({ message: 'Body must include a rates object' });
      }

      const nextRates = { ...DEFAULT_FX_RATES_TO_AED };
      for (const code of CURRENCIES) {
        if (incoming[code] == null) continue;
        const n = Number(incoming[code]);
        if (!Number.isFinite(n) || n <= 0) {
          return res.status(400).json({
            message: `Invalid rate for ${code}. Must be a positive number.`,
          });
        }
        nextRates[code] = code === 'AED' ? 1 : Math.round(n * 1e6) / 1e6;
      }
      nextRates.AED = 1;

      const doc = await FxSettings.ensureDefaults();
      doc.rates = nextRates;
      doc.updatedBy = req.user._id;
      await doc.save();

      const data = await FxSettings.getRates();
      return res.json({
        message: 'Exchange rates updated',
        rates: data.rates,
        base: data.baseCurrency,
        updatedAt: data.updatedAt,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
