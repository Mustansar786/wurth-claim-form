const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const bankSchema = new mongoose.Schema(
  {
    holder: { type: String, default: '' },
    bankName: { type: String, default: '' },
    accountNo: { type: String, default: '' },
    iban: { type: String, default: '' },
    swift: { type: String, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, required: true },
    employeeAccountNo: { type: String, default: '' },
    role: {
      type: String,
      enum: ['claimant', 'finance', 'approver'],
      default: 'claimant',
    },
    bank: { type: bankSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.statics.hashPassword = function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    email: this.email,
    fullName: this.fullName,
    employeeAccountNo: this.employeeAccountNo,
    role: this.role,
    bank: this.bank,
  };
};

module.exports = mongoose.model('User', userSchema);
