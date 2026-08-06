require('dotenv').config();
const { connectDB } = require('./config/db');
const User = require('./models/User');
const FxSettings = require('./models/FxSettings');
const { DEFAULT_FX_RATES_TO_AED } = require('./constants/lookups');

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  const users = [
    {
      email: 'ahmed.ali@wps-gulf.com',
      password: 'Claimant123!',
      fullName: 'Ali Ahmed',
      employeeAccountNo: 'WPS-1024',
      role: 'claimant',
      bank: {
        holder: 'Ali Ahmed',
        bankName: 'Emirates NBD',
        accountNo: '1012003456789',
        iban: 'AE070331234567890123456',
        swift: 'EBILAEAD',
      },
    },
    {
      email: 'sara.khan@wps-gulf.com',
      password: 'Claimant123!',
      fullName: 'Khan Sara',
      employeeAccountNo: 'WPS-1088',
      role: 'claimant',
      bank: {
        holder: 'Khan Sara',
        bankName: 'Mashreq Bank',
        accountNo: '445566778899',
        iban: 'AE460330000012345678901',
        swift: 'BOMLAEAD',
      },
    },
    {
      email: 'finance@wps-gulf.com',
      password: 'Finance123!',
      fullName: 'Finance Desk',
      employeeAccountNo: 'WPS-FIN',
      role: 'finance',
      bank: {},
    },
    {
      email: 'manager@wps-gulf.com',
      password: 'Manager123!',
      fullName: 'Office Manager',
      employeeAccountNo: 'WPS-MGR',
      role: 'approver',
      bank: {},
    },
  ];

  for (const u of users) {
    const passwordHash = await User.hashPassword(u.password);
    await User.findOneAndUpdate(
      { email: u.email },
      {
        email: u.email,
        passwordHash,
        fullName: u.fullName,
        employeeAccountNo: u.employeeAccountNo,
        role: u.role,
        bank: u.bank,
      },
      { upsert: true, new: true }
    );
    console.log(`Seeded ${u.role}: ${u.email} / ${u.password}`);
  }

  await FxSettings.findOneAndUpdate(
    { key: 'default' },
    {
      key: 'default',
      baseCurrency: 'AED',
      rates: { ...DEFAULT_FX_RATES_TO_AED },
    },
    { upsert: true, new: true }
  );
  console.log('Seeded FX rates (Settings):', DEFAULT_FX_RATES_TO_AED);

  console.log('Done.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
