const mongoose = require('mongoose');
const { DEFAULT_FX_RATES_TO_AED } = require('../constants/lookups');

const fxSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    baseCurrency: { type: String, default: 'AED' },
    rates: {
      type: Map,
      of: Number,
      default: () => ({ ...DEFAULT_FX_RATES_TO_AED }),
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

fxSettingsSchema.methods.toRatesObject = function toRatesObject() {
  const out = {};
  if (this.rates instanceof Map) {
    for (const [k, v] of this.rates.entries()) out[k] = Number(v);
  } else if (this.rates && typeof this.rates === 'object') {
    Object.assign(out, this.rates);
  }
  return out;
};

fxSettingsSchema.statics.ensureDefaults = async function ensureDefaults() {
  let doc = await this.findOne({ key: 'default' });
  if (!doc) {
    doc = await this.create({
      key: 'default',
      baseCurrency: 'AED',
      rates: { ...DEFAULT_FX_RATES_TO_AED },
    });
  }
  return doc;
};

fxSettingsSchema.statics.getRates = async function getRates() {
  const doc = await this.ensureDefaults();
  const rates = doc.toRatesObject();
  // Always keep AED at 1
  rates.AED = 1;
  return {
    rates,
    baseCurrency: doc.baseCurrency || 'AED',
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
  };
};

module.exports = mongoose.model('FxSettings', fxSettingsSchema);
