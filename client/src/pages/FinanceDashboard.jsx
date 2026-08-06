import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { downloadAuthenticated } from '../utils/download';

function money(n) {
  return Number(n || 0).toLocaleString('en-AE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function FinanceDashboard() {
  const [claims, setClaims] = useState([]);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  async function load(status = filter) {
    setError('');
    const q = status ? `?status=${encodeURIComponent(status)}` : '';
    const { data } = await api.get(`/claims/finance${q}`);
    setClaims(data.claims);
  }

  useEffect(() => {
    load().catch((err) => setError(err.response?.data?.message || 'Failed to load queue'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function setStatus(id, status) {
    setBusyId(id);
    try {
      await api.patch(`/claims/${id}/status`, { status });
      await load(filter);
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    } finally {
      setBusyId('');
    }
  }

  const totalAed = claims.reduce((s, c) => s + (c.totals?.aedTotal || 0), 0);

  return (
    <div className="page">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1>Finance queue</h1>
            <p className="muted" style={{ margin: 0 }}>
              Submitted claims land here for review and export (prototype handoff instead of / plus
              email to the finance distribution list).
            </p>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                downloadAuthenticated('/claims/export/excel', 'wps-claims-export.xlsx').catch((err) =>
                  setError(err.response?.data?.message || 'Export failed')
                )
              }
            >
              Export Excel
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-row">
        <div className="stat">
          In queue
          <strong>{claims.length}</strong>
        </div>
        <div className="stat">
          AED volume
          <strong>{money(totalAed)}</strong>
        </div>
        <div className="stat">
          Filter
          <select
            style={{ marginTop: 8, width: '100%' }}
            value={filter}
            onChange={(e) => {
              const v = e.target.value;
              setFilter(v);
              load(v).catch((err) => setError(err.response?.data?.message || 'Failed'));
            }}
          >
            <option value="">All (non-draft)</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="reopened">Reopened</option>
          </select>
        </div>
      </div>

      <div className="card">
        {!claims.length ? (
          <div className="empty">No claims in this view yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Claimant</th>
                  <th>Submitted</th>
                  <th>AED Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c._id}>
                    <td>{c.referenceNo}</td>
                    <td>
                      {c.claimantSnapshot?.fullName}
                      <div className="muted">{c.claimantSnapshot?.email}</div>
                    </td>
                    <td>{c.submittedAt ? new Date(c.submittedAt).toLocaleString() : '—'}</td>
                    <td>{money(c.totals?.aedTotal)}</td>
                    <td>
                      <span className={`status status-${c.status}`}>{c.status}</span>
                    </td>
                    <td>
                      <div className="btn-row">
                        <Link className="btn btn-secondary" to={`/claims/${c._id}`}>
                          View
                        </Link>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() =>
                            downloadAuthenticated(`/claims/${c._id}/pdf`, `${c.referenceNo || 'claim'}.pdf`)
                          }
                        >
                          PDF
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={busyId === c._id}
                          onClick={() => setStatus(c._id, 'under_review')}
                        >
                          Review
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={busyId === c._id}
                          onClick={() => setStatus(c._id, 'approved')}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={busyId === c._id}
                          onClick={() => setStatus(c._id, 'reopened')}
                        >
                          Reopen
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
