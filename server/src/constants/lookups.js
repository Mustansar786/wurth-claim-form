/** Reference lookup values adapted from the WPS spreadsheet template */
const CATEGORIES = [
  { code: 'A', name: 'Travel Expenses' },
  { code: 'B', name: 'Office Supplies' },
  { code: 'C', name: 'Meals & Entertainment - Client' },
  { code: 'D', name: 'Telecommunication' },
  { code: 'E', name: 'Marketing' },
  { code: 'F', name: 'Logistics' },
];

const EVENT_PURPOSES = [
  'Business Travel',
  'Client Visit',
  'Training',
  'Conference',
  'Internal Meeting',
  'Marketing Event',
  'Office Operations',
  'Other',
];

const COST_TYPES = [
  { nr: '6100', name: 'Airfare' },
  { nr: '6110', name: 'Hotel / Accommodation' },
  { nr: '6120', name: 'Taxi / Transport' },
  { nr: '6130', name: 'Fuel' },
  { nr: '6200', name: 'Office Stationery' },
  { nr: '6210', name: 'IT Consumables' },
  { nr: '6300', name: 'Client Meals' },
  { nr: '6310', name: 'Entertainment' },
  { nr: '6400', name: 'Mobile / Telecom' },
  { nr: '6500', name: 'Advertising' },
  { nr: '6510', name: 'Promo Materials' },
  { nr: '6600', name: 'Courier / Shipping' },
  { nr: '6610', name: 'Customs / Handling' },
];

const PILLARS = [
  'Sales',
  'Operations',
  'Finance',
  'Marketing',
  'HR',
  'IT',
  'Management',
];

const CURRENCIES = ['AED', 'USD', 'EUR', 'TL', 'CNY'];

/** Default FX rates → AED (seeded into MongoDB; editable in Settings) */
const DEFAULT_FX_RATES_TO_AED = {
  AED: 1,
  USD: 3.6725,
  EUR: 3.98,
  TL: 0.11,
  CNY: 0.51,
};

module.exports = {
  CATEGORIES,
  EVENT_PURPOSES,
  COST_TYPES,
  PILLARS,
  CURRENCIES,
  DEFAULT_FX_RATES_TO_AED,
};
