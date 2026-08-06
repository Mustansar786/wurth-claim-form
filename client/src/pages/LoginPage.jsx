import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ALLOWED_EMAIL_DOMAINS, validateCorporateEmail } from '../utils/corporateEmail';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('ahmed.ali@wps-gulf.com');
  const [password, setPassword] = useState('Claimant123!');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'finance' || user.role === 'approver' ? '/finance' : '/'} replace />;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');

    const check = validateCorporateEmail(email);
    if (!check.ok) {
      setError(check.message);
      return;
    }

    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      navigate(u.role === 'finance' || u.role === 'approver' ? '/finance' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  function onEmailBlur() {
    if (!email.trim()) return;
    const check = validateCorporateEmail(email);
    if (!check.ok) setError(check.message);
    else if (error.toLowerCase().includes('gmail') || error.toLowerCase().includes('personal') || error.toLowerCase().includes('corporate')) {
      setError('');
    }
  }

  return (
    <div className="login-page">
      <div className="card login-card">
        <div className="brand-bar" />
        <p className="brand-kicker">Würth Professional Solutions</p>
        <h1>Expense Claim Form</h1>
        <p className="muted">
          Corporate email sign-in only — Gmail, Yahoo, Outlook and other personal emails are blocked.
        </p>
        {error && <div className="alert alert-error">{error}</div>}
        <form className="form-grid" onSubmit={onSubmit} style={{ marginTop: '1rem' }}>
          <label className="field">
            Corporate email
            <input
              type="email"
              autoComplete="username"
              placeholder={`name@${ALLOWED_EMAIL_DOMAINS[0]}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={onEmailBlur}
              required
            />
          </label>
          <label className="field">
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <div className="demo-users">
          <strong>Allowed domains:</strong>{' '}
          {ALLOWED_EMAIL_DOMAINS.map((d) => (
            <code key={d}>@{d}</code>
          )).reduce((acc, el, i) => (i === 0 ? [el] : [...acc, ', ', el]), [])}
          <br />
          <br />
          <strong>Demo accounts</strong>
          <br />
          Claimant: <code>ahmed.ali@wps-gulf.com</code> / <code>Claimant123!</code>
          <br />
          Finance: <code>finance@wps-gulf.com</code> / <code>Finance123!</code>
        </div>
      </div>
    </div>
  );
}
