import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

function money(n) {
  return Number(n || 0).toLocaleString('en-AE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ClaimantHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  if (user.role === 'finance' || user.role === 'approver') {
    return <Navigate to="/finance" replace />;
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get('/claims/mine');
        if (!cancelled) setClaims(data.claims);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load claims');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function newClaim() {
    setCreating(true);
    setError('');
    try {
      const now = new Date();
      const claimDate = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
      const { data } = await api.post('/claims', {
        claimDate,
        lineItems: [],
      });
      navigate(`/claims/${data.claim._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create claim');
    } finally {
      setCreating(false);
    }
  }

  const drafts = claims.filter((c) => c.status === 'draft' || c.status === 'reopened');
  const submitted = claims.filter((c) => c.status !== 'draft' && c.status !== 'reopened');

  return (
    <div className="page">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1>My expense claims</h1>
            <p className="muted" style={{ margin: 0 }}>
              Hello {user.fullName}. Your name, email and bank details come from your profile —
              they are not free-typed on the form.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={newClaim} disabled={creating}>
            {creating ? 'Creating…' : 'New claim'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-row">
        <div className="stat">
          Drafts / reopened
          <strong>{drafts.length}</strong>
        </div>
        <div className="stat">
          Submitted
          <strong>{submitted.length}</strong>
        </div>
        <div className="stat">
          Profile account
          <strong style={{ fontSize: '1rem' }}>{user.employeeAccountNo || '—'}</strong>
        </div>
      </div>

      <div className="card">
        <h2>Claims</h2>
        {!claims.length ? (
          <div className="empty">No claims yet. Start a new claim to replace the spreadsheet flow.</div>
        ) : (
          <div className="table-wrap">
            <table className="data" style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>AED Total</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c._id}>
                    <td>{c.referenceNo || '— (draft)'}</td>
                    <td>{c.claimDate}</td>
                    <td>
                      <span className={`status status-${c.status}`}>{c.status}</span>
                    </td>
                    <td>{money(c.totals?.aedTotal)}</td>
                    <td>{new Date(c.updatedAt).toLocaleString()}</td>
                    <td>
                      <Link className="btn btn-secondary" to={`/claims/${c._id}`}>
                        Open
                      </Link>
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
