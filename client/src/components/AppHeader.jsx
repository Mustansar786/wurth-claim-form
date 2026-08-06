import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AppHeader() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <>
      <div className="brand-bar" />
      <header className="top-nav">
        <div className="brand-block">
          <span className="brand-kicker">Würth Professional Solutions</span>
          <Link to="/" className="brand-title">
            Expense Claim
          </Link>
        </div>
        <div className="nav-meta">
          <span>
            {user.fullName} · {user.email}
          </span>
          <span className="role-pill">{user.role}</span>
          {(user.role === 'finance' || user.role === 'approver') && (
            <Link className="btn btn-secondary" to="/finance">
              Finance queue
            </Link>
          )}
          <Link className="btn btn-secondary" to="/settings">
            Currency settings
          </Link>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>
    </>
  );
}
