import ReceiptUploader from './ReceiptUploader';

const CATEGORY_META = [
  { code: 'A', name: 'Travel Expenses' },
  { code: 'B', name: 'Office Supplies' },
  { code: 'C', name: 'Meals & Entertainment - Client' },
  { code: 'D', name: 'Telecommunication' },
  { code: 'E', name: 'Marketing' },
  { code: 'F', name: 'Logistics' },
];

function money(n) {
  return Number(n || 0).toLocaleString('en-AE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function emptyLine(category) {
  return {
    category,
    eventPurpose: '',
    costTypeNr: '',
    costTypeName: '',
    pillarName: '',
    date: '',
    description: '',
    country: '',
    currency: 'AED',
    originalAmount: 0,
    fxRateToAed: 1,
    aedAmount: 0,
    receiptNo: '',
    attachments: [],
  };
}

export default function LineItemsTable({
  lineItems,
  onChange,
  lookups,
  fxRates,
  readOnly,
}) {
  const rates = fxRates || lookups?.FX_RATES_TO_AED || { AED: 1 };

  function updateLine(globalIdx, patch) {
    const next = lineItems.map((li, i) => {
      if (i !== globalIdx) return li;
      const merged = { ...li, ...patch };
      const currency = (merged.currency || 'AED').toUpperCase();
      const rate = rates[currency] ?? 1;
      const originalAmount = Number(merged.originalAmount) || 0;
      merged.currency = currency;
      merged.fxRateToAed = rate;
      merged.aedAmount = Math.round(originalAmount * rate * 100) / 100;
      if (patch.costTypeNr != null) {
        const ct = (lookups?.COST_TYPES || []).find((c) => c.nr === patch.costTypeNr);
        if (ct) merged.costTypeName = ct.name;
      }
      return merged;
    });
    onChange(next);
  }

  function addLine(category) {
    onChange([...lineItems, emptyLine(category)]);
  }

  function removeLine(globalIdx) {
    onChange(lineItems.filter((_, i) => i !== globalIdx));
  }

  const grandTotal = lineItems.reduce((s, li) => s + (Number(li.aedAmount) || 0), 0);

  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th>Event / Purpose</th>
            <th>FL Cost type Nr</th>
            <th>FL Cost type Name</th>
            <th>Pillar Name</th>
            <th>Date</th>
            <th>Description</th>
            <th>Country</th>
            <th>Currency</th>
            <th>Amount</th>
            <th>FX→AED</th>
            <th>AED amount</th>
            <th>Receipt No.</th>
            <th>Receipts</th>
            {!readOnly && <th />}
          </tr>
        </thead>
        <tbody>
          {CATEGORY_META.map((cat) => {
            const rows = lineItems
              .map((li, idx) => ({ li, idx }))
              .filter(({ li }) => li.category === cat.code);
            const sub = rows.reduce((s, { li }) => s + (Number(li.aedAmount) || 0), 0);
            return (
              <CategoryBlock
                key={cat.code}
                cat={cat}
                rows={rows}
                sub={sub}
                lookups={lookups}
                rates={rates}
                readOnly={readOnly}
                updateLine={updateLine}
                removeLine={removeLine}
                addLine={addLine}
              />
            );
          })}
          <tr className="total-row">
            <td colSpan={10}>AED Total Amount</td>
            <td>{money(grandTotal)}</td>
            <td colSpan={readOnly ? 2 : 3} />
          </tr>
        </tbody>
      </table>
      <p
        style={{
          margin: 0,
          padding: '0.75rem',
          background: '#fff5f7',
          color: 'var(--wps-red-dark)',
          fontWeight: 700,
          fontSize: '0.85rem',
          textAlign: 'center',
        }}
      >
        PLEASE MAKE SURE TO ATTACH ALL THE RECEIPTS YOU ARE CLAIMING.
      </p>
      <p className="lock-note" style={{ padding: '0.35rem 0.75rem' }}>
        Invoice is not paying in AED
      </p>
    </div>
  );
}

function CategoryBlock({
  cat,
  rows,
  sub,
  lookups,
  rates,
  readOnly,
  updateLine,
  removeLine,
  addLine,
}) {
  return (
    <>
      <tr>
        <td className="section-head" colSpan={readOnly ? 13 : 14}>
          {cat.code}: {cat.name}
          {!readOnly && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginLeft: 12, padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
              onClick={() => addLine(cat.code)}
            >
              + Add line
            </button>
          )}
        </td>
      </tr>
      {rows.length === 0 && (
        <tr>
          <td colSpan={readOnly ? 13 : 14} className="muted" style={{ fontStyle: 'italic' }}>
            No lines in this category
          </td>
        </tr>
      )}
      {rows.map(({ li, idx }) => (
        <tr key={li._id || idx}>
          <td>
            <select
              disabled={readOnly}
              value={li.eventPurpose || ''}
              onChange={(e) => updateLine(idx, { eventPurpose: e.target.value })}
            >
              <option value="">Select…</option>
              {(lookups?.EVENT_PURPOSES || []).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </td>
          <td>
            <select
              disabled={readOnly}
              value={li.costTypeNr || ''}
              onChange={(e) => updateLine(idx, { costTypeNr: e.target.value })}
            >
              <option value="">—</option>
              {(lookups?.COST_TYPES || []).map((c) => (
                <option key={c.nr} value={c.nr}>
                  {c.nr}
                </option>
              ))}
            </select>
          </td>
          <td>
            <input disabled readOnly value={li.costTypeName || ''} placeholder="Auto" />
          </td>
          <td>
            <select
              disabled={readOnly}
              value={li.pillarName || ''}
              onChange={(e) => updateLine(idx, { pillarName: e.target.value })}
            >
              <option value="">Select…</option>
              {(lookups?.PILLARS || []).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </td>
          <td>
            <input
              type="date"
              disabled={readOnly}
              value={li.date || ''}
              onChange={(e) => updateLine(idx, { date: e.target.value })}
            />
          </td>
          <td>
            <input
              disabled={readOnly}
              value={li.description || ''}
              onChange={(e) => updateLine(idx, { description: e.target.value })}
            />
          </td>
          <td>
            <input
              disabled={readOnly}
              value={li.country || ''}
              onChange={(e) => updateLine(idx, { country: e.target.value })}
            />
          </td>
          <td>
            <select
              disabled={readOnly}
              value={li.currency || 'AED'}
              onChange={(e) => updateLine(idx, { currency: e.target.value })}
            >
              {(lookups?.CURRENCIES || Object.keys(rates)).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </td>
          <td>
            <input
              type="number"
              min="0"
              step="0.01"
              disabled={readOnly}
              value={li.originalAmount ?? 0}
              onChange={(e) => updateLine(idx, { originalAmount: e.target.value })}
            />
          </td>
          <td>{Number(li.fxRateToAed || rates[li.currency] || 1).toFixed(4)}</td>
          <td>{money(li.aedAmount)}</td>
          <td>
            <input
              disabled={readOnly}
              value={li.receiptNo || ''}
              onChange={(e) => updateLine(idx, { receiptNo: e.target.value })}
            />
          </td>
          <td style={{ minWidth: 160 }}>
            <ReceiptUploader
              disabled={readOnly}
              attachments={li.attachments || []}
              onChange={(attachments) => updateLine(idx, { attachments })}
            />
          </td>
          {!readOnly && (
            <td>
              <button type="button" className="btn btn-ghost" onClick={() => removeLine(idx)}>
                Remove
              </button>
            </td>
          )}
        </tr>
      ))}
      <tr className="subtotal-row">
        <td colSpan={10}>AED Sub Total {cat.code}</td>
        <td>{money(sub)}</td>
        <td colSpan={readOnly ? 2 : 3} />
      </tr>
    </>
  );
}

export { emptyLine, CATEGORY_META };
