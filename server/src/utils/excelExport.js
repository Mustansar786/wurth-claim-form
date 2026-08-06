const ExcelJS = require('exceljs');

async function buildClaimsWorkbook(claims) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Claims');
  ws.columns = [
    { header: 'Reference', key: 'referenceNo', width: 16 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Claimant', key: 'claimant', width: 22 },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Claim Date', key: 'claimDate', width: 12 },
    { header: 'Submitted At', key: 'submittedAt', width: 22 },
    { header: 'AED Total', key: 'aedTotal', width: 12 },
    { header: 'Lines', key: 'lineCount', width: 8 },
  ];

  claims.forEach((c) => {
    ws.addRow({
      referenceNo: c.referenceNo,
      status: c.status,
      claimant: c.claimantSnapshot?.fullName,
      email: c.claimantSnapshot?.email,
      claimDate: c.claimDate,
      submittedAt: c.submittedAt ? new Date(c.submittedAt).toISOString() : '',
      aedTotal: c.totals?.aedTotal,
      lineCount: c.lineItems?.length || 0,
    });
  });

  const lines = wb.addWorksheet('Line Items');
  lines.columns = [
    { header: 'Reference', key: 'referenceNo', width: 16 },
    { header: 'Category', key: 'category', width: 10 },
    { header: 'Event/Purpose', key: 'eventPurpose', width: 18 },
    { header: 'Cost Type Nr', key: 'costTypeNr', width: 12 },
    { header: 'Cost Type Name', key: 'costTypeName', width: 20 },
    { header: 'Pillar', key: 'pillarName', width: 14 },
    { header: 'Date', key: 'date', width: 12 },
    { header: 'Description', key: 'description', width: 28 },
    { header: 'Country', key: 'country', width: 12 },
    { header: 'Currency', key: 'currency', width: 10 },
    { header: 'Original Amount', key: 'originalAmount', width: 14 },
    { header: 'FX Rate→AED', key: 'fxRateToAed', width: 12 },
    { header: 'AED Amount', key: 'aedAmount', width: 12 },
    { header: 'Receipt No.', key: 'receiptNo', width: 14 },
  ];

  claims.forEach((c) => {
    (c.lineItems || []).forEach((li) => {
      lines.addRow({
        referenceNo: c.referenceNo,
        category: li.category,
        eventPurpose: li.eventPurpose,
        costTypeNr: li.costTypeNr,
        costTypeName: li.costTypeName,
        pillarName: li.pillarName,
        date: li.date,
        description: li.description,
        country: li.country,
        currency: li.currency,
        originalAmount: li.originalAmount,
        fxRateToAed: li.fxRateToAed,
        aedAmount: li.aedAmount,
        receiptNo: li.receiptNo,
      });
    });
  });

  return wb;
}

module.exports = { buildClaimsWorkbook };
