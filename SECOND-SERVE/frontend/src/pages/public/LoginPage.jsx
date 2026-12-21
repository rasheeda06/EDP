import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const DEMO_ACCOUNTS = [
  { label: 'Customer Demo', email: 'customer@secondserve.demo', role: 'Customer' },
  { label: 'Restaurant Demo (Koramangala Crumb)', email: 'bakery@secondserve.demo', role: 'Restaurant' },
  { label: 'Admin Demo', email: 'admin@secondserve.demo', role: 'Admin' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email, password });
      addToast(`Welcome back, ${user.full_name}!`);
      const target =
        location.state?.from ||
        (user.role === 'restaurant'
          ? '/restaurant'
          : user.role === 'admin'
          ? '/admin'
          : '/customer');
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card animate-fade-up">
        <span className="eyebrow">Welcome Back</span>
        <h1 style={{ fontSize: 30, marginBottom: 6 }}>Log in to Second Serve</h1>
        <p className="text-sm text-muted mb-4">
          Access your customer orders, restaurant dashboard, or admin console.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          {error && <div className="alert alert-danger">{error}</div>}
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            <LogIn size={17} />
            {loading ? 'Signing in...' : 'Log In'}
          </button>
        </form>

        <div className="demo-cred-box">
          <div className="flex gap-sm text-xs font-bold text-green mb-1" style={{ alignItems: 'center' }}>
            <KeyRound size={14} /> Quick-fill Fictional Demo Emails
          </div>
          <p className="text-xs text-muted mb-2">
            Click an account to populate its email, then enter the demo password from README /
            your local <code>backend/.env</code> file.
          </p>
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              className="demo-cred-btn"
              onClick={() => setEmail(acc.email)}
            >
              <span>
                <strong>{acc.label}</strong> · {acc.email}
              </span>
              <span className="badge badge-green">{acc.role}</span>
            </button>
          ))}
        </div>

        <p className="text-sm text-muted mt-4" style={{ textAlign: 'center' }}>
          New to Second Serve?{' '}
          <Link to="/register" className="text-green font-bold">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
