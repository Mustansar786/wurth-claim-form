const PDFDocument = require('pdfkit');

function money(n) {
  return Number(n || 0).toLocaleString('en-AE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function buildClaimPdf(claim, res) {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${claim.referenceNo || 'claim'}.pdf"`
  );
  doc.pipe(res);

  // Würth-style red header bar
  doc.rect(40, 40, 515, 8).fill('#C8102E');
  doc.fillColor('#111').fontSize(8).text('WÜRTH PROFESSIONAL SOLUTIONS', 40, 54);
  doc.fontSize(16).font('Helvetica-Bold').text('Expense Claim Form', 40, 66);
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor('#444')
    .text(
      'WÜRTH PROFESSIONAL SOLUTIONS LLC\nTRADE CENTER FIRST, LATIFA TOWER\nMARINA PEARL BUSINESS CENTER, DUBAI\nUNITED ARAB EMIRATES',
      350,
      54,
      { align: 'right', width: 205 }
    );

  doc.moveDown(2);
  doc.fillColor('#111').fontSize(10);
  const snap = claim.claimantSnapshot || {};
  doc.text(`Reference: ${claim.referenceNo || '—'}`, 40);
  doc.text(`Date: ${claim.claimDate || '—'}   |   Status: ${claim.status}`);
  doc.text(`Employee: ${snap.fullName || '—'}   |   Email: ${snap.email || '—'}`);
  doc.text(`Account No.: ${snap.employeeAccountNo || '—'}`);
  doc.moveDown();

  const categories = ['A', 'B', 'C', 'D', 'E', 'F'];
  const names = {
    A: 'Travel Expenses',
    B: 'Office Supplies',
    C: 'Meals & Entertainment - Client',
    D: 'Telecommunication',
    E: 'Marketing',
    F: 'Logistics',
  };

  categories.forEach((code) => {
    const lines = (claim.lineItems || []).filter((l) => l.category === code);
    if (!lines.length) return;
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#C8102E').text(`${code}: ${names[code]}`);
    doc.fillColor('#111').font('Helvetica').fontSize(8);
    lines.forEach((li, idx) => {
      doc.text(
        `${idx + 1}. ${li.date || ''} | ${li.description || li.eventPurpose || ''} | ${li.country || ''} | ${li.currency} ${money(li.originalAmount)} @ ${li.fxRateToAed} = AED ${money(li.aedAmount)} | Rct: ${li.receiptNo || '—'}`
      );
    });
    const sub = lines.reduce((s, l) => s + (l.aedAmount || 0), 0);
    doc.font('Helvetica-Bold').text(`AED Sub Total ${code}: ${money(sub)}`);
    doc.moveDown(0.5);
  });

  doc.moveDown();
  doc.fontSize(12).font('Helvetica-Bold').fillColor('#111');
  doc.text(`AED Total Amount: ${money(claim.totals?.aedTotal)}`);
  doc.moveDown();
  doc.font('Helvetica').fontSize(9).fillColor('#C8102E');
  doc.text('PLEASE MAKE SURE TO ATTACH ALL THE RECEIPTS YOU ARE CLAIMING.');
  doc.fillColor('#666').fontSize(8).text('Invoice is not paying in AED', { oblique: true });
  doc.moveDown();

  const bank = claim.bankSnapshot || {};
  doc.fillColor('#111').fontSize(10).font('Helvetica-Bold').text('Payment details');
  doc.font('Helvetica').fontSize(9);
  doc.text(`Holder: ${bank.holder || '—'}`);
  doc.text(`Bank: ${bank.bankName || '—'}`);
  doc.text(`Account No.: ${bank.accountNo || '—'}`);
  doc.text(`IBAN: ${bank.iban || '—'}`);
  doc.text(`SWIFT: ${bank.swift || '—'}`);
  doc.moveDown();
  doc.fontSize(7).fillColor('#666');
  doc.text(
    'Expenses will be only reimbursed after presentation of full documentation, copy of original receipt and only for company-related expenses that have been pre-authorized in writing by the Office.'
  );
  doc.moveDown();
  doc.fillColor('#111').fontSize(10).text('Thank you for your cooperation.');

  doc.end();
}

module.exports = { buildClaimPdf };
