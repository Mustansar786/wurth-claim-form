import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const CURRENCY_LABELS = {
  AED: 'UAE Dirham (base)',
  USD: 'US Dollar',
  EUR: 'Euro',
  TL: 'Turkish Lira',
  CNY: 'Chinese Yuan',
};

export default function SettingsPage() {
  const { user } = useAuth();
  const canEdit = user.role === 'finance' || user.role === 'approver';
  const [rates, setRates] = useState({});
  const [updatedAt, setUpdatedAt] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/settings/fx-rates');
      setRates({ ...data.rates, AED: 1 });
      setUpdatedAt(data.updatedAt);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load exchange rates');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function onRateChange(code, value) {
    setRates((prev) => ({ ...prev, [code]: value }));
    setSuccess('');
  }

  async function onSave(e) {
    e.preventDefault();
    if (!canEdit) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const payload = {};
      Object.keys(rates).forEach((code) => {
        payload[code] = Number(rates[code]);
      });
      payload.AED = 1;
      const { data } = await api.put('/settings/fx-rates', { rates: payload });
      setRates({ ...data.rates, AED: 1 });
      setUpdatedAt(data.updatedAt);
      setSuccess('Exchange rates saved. New drafts and claims will use these rates.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save rates');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="btn-row" style={{ marginBottom: '0.75rem' }}>
        <Link className="btn btn-secondary" to={canEdit ? '/finance' : '/'}>
          ← Back
        </Link>
      </div>

      <div className="card">
        <h1>Currency settings</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          Exchange rates are stored against <strong>AED</strong>. Claim forms use these rates for
          conversion; on submit each line stores the rate applied for audit.
        </p>
        {!canEdit && (
          <div className="alert alert-info">
            View only — Finance or Approver can change these rates.
          </div>
        )}
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}
      </div>

      <div className="card">
        {loading ? (
          <p className="muted">Loading rates…</p>
        ) : (
          <form className="form-grid" onSubmit={onSave}>
            {Object.keys(CURRENCY_LABELS).map((code) => (
              <label className="field" key={code}>
                {code} — {CURRENCY_LABELS[code]}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="muted" style={{ whiteSpace: 'nowrap' }}>
                    1 {code} =
                  </span>
                  <input
                    type="number"
                    step="0.000001"
                    min="0.000001"
                    required
                    disabled={!canEdit || code === 'AED'}
                    value={rates[code] ?? ''}
                    onChange={(e) => onRateChange(code, e.target.value)}
                  />
                  <span className="muted">AED</span>
                </div>
              </label>
            ))}

            {updatedAt && (
              <p className="muted" style={{ margin: 0 }}>
                Last updated: {new Date(updatedAt).toLocaleString()}
              </p>
            )}

            {canEdit && (
              <div className="btn-row">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Saving…' : 'Save exchange rates'}
                </button>
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={load}>
                  Reset from server
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
