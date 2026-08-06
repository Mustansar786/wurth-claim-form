const { DEFAULT_FX_RATES_TO_AED } = require('../constants/lookups');
const FxSettings = require('../models/FxSettings');

async function getCurrentRates() {
  const { rates, baseCurrency, updatedAt } = await FxSettings.getRates();
  return { rates, baseCurrency, updatedAt };
}

function getFxRate(currency, rates = DEFAULT_FX_RATES_TO_AED) {
  const key = String(currency || 'AED').toUpperCase();
  if (!(key in rates)) {
    throw new Error(`Unsupported currency: ${currency}`);
  }
  return Number(rates[key]);
}

function toAed(amount, currency, rates = DEFAULT_FX_RATES_TO_AED) {
  const rate = getFxRate(currency, rates);
  const n = Number(amount) || 0;
  return {
    fxRateToAed: rate,
    aedAmount: Math.round(n * rate * 100) / 100,
  };
}

/** Recalculate AED amounts using the provided rates map (from Settings / DB). */
function normalizeLineItems(items = [], rates = DEFAULT_FX_RATES_TO_AED) {
  return items.map((item) => {
    const raw = typeof item.toObject === 'function' ? item.toObject() : item;
    const currency = (raw.currency || 'AED').toUpperCase();
    const originalAmount = Number(raw.originalAmount) || 0;
    const { fxRateToAed, aedAmount } = toAed(originalAmount, currency, rates);
    return {
      ...raw,
      currency,
      originalAmount,
      fxRateToAed,
      aedAmount,
    };
  });
}

function sumAed(lineItems = []) {
  return Math.round(lineItems.reduce((s, li) => s + (Number(li.aedAmount) || 0), 0) * 100) / 100;
}

function makeReferenceNo() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `WPS-${y}${m}-${rand}`;
}

module.exports = {
  getCurrentRates,
  getFxRate,
  toAed,
  normalizeLineItems,
  sumAed,
  makeReferenceNo,
  DEFAULT_FX_RATES_TO_AED,
};
