import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import LineItemsTable from '../components/LineItemsTable';
import ReceiptUploader from '../components/ReceiptUploader';
import { downloadAuthenticated } from '../utils/download';

function money(n) {
  return Number(n || 0).toLocaleString('en-AE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ClaimFormPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [claim, setClaim] = useState(null);
  const [lookups, setLookups] = useState(null);
  const [error, setError] = useState('');
  const [saveState, setSaveState] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const saveTimer = useRef(null);
  const claimRef = useRef(null);

  const editable = claim && (claim.status === 'draft' || claim.status === 'reopened');
  const isOwner = claim && String(claim.claimant) === String(user.id);
  const isFinance = user.role === 'finance' || user.role === 'approver';

  const load = useCallback(async () => {
    setError('');
    const [cRes, lRes] = await Promise.all([
      api.get(`/claims/${id}`),
      api.get('/claims/lookups'),
    ]);
    setClaim(cRes.data.claim);
    setLookups(lRes.data);
  }, [id]);

  useEffect(() => {
    load().catch((err) => setError(err.response?.data?.message || 'Failed to load claim'));
  }, [load]);

  // Keep FX rates in sync if Finance updates them in Settings
  useEffect(() => {
    async function refreshRates() {
      try {
        const { data } = await api.get('/settings/fx-rates');
        setLookups((prev) =>
          prev ? { ...prev, FX_RATES_TO_AED: data.rates, fxUpdatedAt: data.updatedAt } : prev
        );
      } catch {
        /* ignore background refresh errors */
      }
    }
    const onFocus = () => refreshRates();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  useEffect(() => {
    claimRef.current = claim;
  }, [claim]);

  const persist = useCallback(
    async (nextClaim, { silent } = {}) => {
      if (!nextClaim || !(nextClaim.status === 'draft' || nextClaim.status === 'reopened')) return;
      if (!silent) setSaveState('Saving…');
      try {
        const { data } = await api.put(`/claims/${id}`, {
          claimDate: nextClaim.claimDate,
          lineItems: nextClaim.lineItems,
          claimAttachments: nextClaim.claimAttachments,
        });
        setClaim(data.claim);
        setSaveState(`Saved ${new Date().toLocaleTimeString()}`);
      } catch (err) {
        setSaveState('');
        setError(err.response?.data?.message || 'Autosave failed');
      }
    },
    [id]
  );

  function scheduleSave(next) {
    setClaim(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persist(next, { silent: true }), 700);
  }

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    []
  );

  async function submitClaim() {
    setSubmitting(true);
    setError('');
    setConfirmation(null);
    try {
      if (claimRef.current) await persist(claimRef.current, { silent: true });
      const { data } = await api.post(`/claims/${id}/submit`);
      setClaim(data.claim);
      setConfirmation(data.confirmation);
      setSaveState('');
    } catch (err) {
      setError(err.response?.data?.message || 'Submit failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (!claim || !lookups) {
    return (
      <div className="page">
        <div className="card">{error || 'Loading claim…'}</div>
      </div>
    );
  }

  const snapName = claim.claimantSnapshot?.fullName || user.fullName;
  const snapEmail = claim.claimantSnapshot?.email || user.email;
  const snapAcct = claim.claimantSnapshot?.employeeAccountNo || user.employeeAccountNo;
  const bank = claim.bankSnapshot?.holder ? claim.bankSnapshot : user.bank;

  return (
    <div className="page">
      <div className="btn-row" style={{ marginBottom: '0.75rem' }}>
        <Link className="btn btn-secondary" to={isFinance && !isOwner ? '/finance' : '/'}>
          ← Back
        </Link>
        {(claim.referenceNo || claim.status !== 'draft') && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              downloadAuthenticated(`/claims/${claim._id}/pdf`, `${claim.referenceNo || 'claim'}.pdf`).catch(
                (err) => setError(err.response?.data?.message || 'PDF download failed')
              )
            }
          >
            Download PDF
          </button>
        )}
        <span className="save-indicator">{saveState}</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {confirmation && (
        <div className="alert alert-success">
          Submitted. Reference <strong>{confirmation.referenceNo}</strong>. Confirmation “email”
          simulated to {confirmation.emailToClaimant}; Finance notified at{' '}
          {confirmation.emailToFinance}.
        </div>
      )}

      <div className="card">
        <div className="claim-header">
          <div>
            <p className="brand-kicker">Würth Professional Solutions</p>
            <h1>Expense Claim Form</h1>
            <div className="brand-bar" style={{ width: 120, margin: '0.6rem 0 1rem' }} />
            <div className="form-grid two">
              <label className="field">
                Date
                <input
                  value={claim.claimDate || ''}
                  disabled={!editable || !isOwner}
                  onChange={(e) => scheduleSave({ ...claim, claimDate: e.target.value })}
                />
              </label>
              <label className="field">
                Status
                <div style={{ paddingTop: 6 }}>
                  <span className={`status status-${claim.status}`}>{claim.status}</span>
                  {claim.referenceNo && (
                    <span className="muted" style={{ marginLeft: 8 }}>
                      {claim.referenceNo}
                    </span>
                  )}
                </div>
              </label>
              <label className="field">
                Employee Name
                <input value={snapName} disabled readOnly />
              </label>
              <label className="field">
                Account No.
                <input value={snapAcct || ''} disabled readOnly />
              </label>
              <label className="field">
                Email (from login)
                <input value={snapEmail} disabled readOnly />
              </label>
            </div>
            <p className="lock-note">Locked fields are populated from the authenticated user profile.</p>
          </div>
          <div className="company-address">
            WÜRTH PROFESSIONAL SOLUTIONS LLC
            <br />
            TRADE CENTER FIRST, LATIFA TOWER
            <br />
            MARINA PEARL BUSINESS CENTER, DUBAI
            <br />
            UNITED ARAB EMIRATES
            <br />
            mail@wps-gulf.com
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Expense lines</h2>
        <p className="muted">
          Enter amounts in USD, EUR, TL, CNY or AED — converted to AED automatically using the live
          prototype FX table (rate stored per line for audit).
        </p>
        <LineItemsTable
          lineItems={claim.lineItems || []}
          lookups={lookups}
          fxRates={lookups.FX_RATES_TO_AED}
          readOnly={!editable || !isOwner}
          onChange={(lineItems) => scheduleSave({ ...claim, lineItems })}
        />
      </div>

      <div className="card">
        <h2>Claim-level receipts</h2>
        <ReceiptUploader
          disabled={!editable || !isOwner}
          attachments={claim.claimAttachments || []}
          onChange={(claimAttachments) => scheduleSave({ ...claim, claimAttachments })}
        />
      </div>

      <div className="card">
        <h2>Payment details</h2>
        <p className="muted">Taken from your profile at submit time (not typed on the form).</p>
        <div className="form-grid two">
          <label className="field">
            Holder
            <input value={bank?.holder || ''} disabled readOnly />
          </label>
          <label className="field">
            Bank
            <input value={bank?.bankName || ''} disabled readOnly />
          </label>
          <label className="field">
            Account No.
            <input value={bank?.accountNo || ''} disabled readOnly />
          </label>
          <label className="field">
            IBAN
            <input value={bank?.iban || ''} disabled readOnly />
          </label>
          <label className="field">
            SWIFT
            <input value={bank?.swift || ''} disabled readOnly />
          </label>
          <label className="field">
            AED Total
            <input value={money(claim.totals?.aedTotal)} disabled readOnly />
          </label>
        </div>
        <p className="lock-note" style={{ marginTop: '1rem' }}>
          Expenses will be only reimbursed after presentation of full documentation, copy of original
          receipt and only for company-related expenses that have been pre-authorized in writing by
          the Office.
        </p>
        <p style={{ marginTop: '0.75rem' }}>Thank you for your cooperation.</p>

        {editable && isOwner && (
          <div className="btn-row" style={{ marginTop: '1.25rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => persist(claim)}
            >
              Save draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting || !(claim.lineItems || []).length}
              onClick={submitClaim}
            >
              {submitting ? 'Submitting…' : 'Submit to Finance'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
