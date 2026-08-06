const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
  {
    originalName: String,
    filename: String,
    mimeType: String,
    size: Number,
    path: String,
    optimized: { type: Boolean, default: false },
  },
  { _id: true }
);

const lineItemSchema = new mongoose.Schema(
  {
    category: { type: String, required: true }, // A–F
    eventPurpose: { type: String, default: '' },
    costTypeNr: { type: String, default: '' },
    costTypeName: { type: String, default: '' },
    pillarName: { type: String, default: '' },
    date: { type: String, default: '' },
    description: { type: String, default: '' },
    country: { type: String, default: '' },
    currency: { type: String, default: 'AED' },
    originalAmount: { type: Number, default: 0 },
    fxRateToAed: { type: Number, default: 1 },
    aedAmount: { type: Number, default: 0 },
    receiptNo: { type: String, default: '' },
    attachments: [attachmentSchema],
  },
  { _id: true }
);

const claimSchema = new mongoose.Schema(
  {
    referenceNo: { type: String, unique: true, sparse: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    claimDate: { type: String, default: '' },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'reopened'],
      default: 'draft',
    },
    lineItems: { type: [lineItemSchema], default: [] },
    claimAttachments: { type: [attachmentSchema], default: [] },
    totals: {
      aedTotal: { type: Number, default: 0 },
    },
    /** Snapshot of bank details at submit time (from user profile) */
    bankSnapshot: {
      holder: String,
      bankName: String,
      accountNo: String,
      iban: String,
      swift: String,
    },
    claimantSnapshot: {
      fullName: String,
      email: String,
      employeeAccountNo: String,
    },
    submittedAt: Date,
    version: { type: Number, default: 1 },
    previousVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim' },
    financeNotes: { type: String, default: '' },
    auditLog: [
      {
        action: String,
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
        meta: mongoose.Schema.Types.Mixed,
      },
    ],
  },
  { timestamps: true }
);

claimSchema.index({ claimant: 1, status: 1 });
claimSchema.index({ status: 1, submittedAt: -1 });

module.exports = mongoose.model('Claim', claimSchema);
