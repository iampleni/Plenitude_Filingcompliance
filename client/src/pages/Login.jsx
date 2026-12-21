import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SocialLogin from '../components/SocialLogin.jsx';
import OtpLogin from '../components/OtpLogin.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('password'); // 'password' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const go = (user) => {
    const from = location.state?.from;
    navigate(user.role === 'admin' ? '/admin' : from || '/dashboard', { replace: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email, password);
      go(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
  };

  return (
    <div className="container page">
      <div className="auth-wrap">
        <div className="card">
          <h2>Log in</h2>
          <p className="muted small mb-2">Welcome back to TaxDesk.</p>

          <div className="tabs">
            <button
              type="button"
              className={mode === 'password' ? 'tab active' : 'tab'}
              onClick={() => switchMode('password')}
            >
              Email &amp; password
            </button>
            <button
              type="button"
              className={mode === 'otp' ? 'tab active' : 'tab'}
              onClick={() => switchMode('otp')}
            >
              Mobile OTP
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {mode === 'password' ? (
            <form onSubmit={submit}>
              <div className="field">
                <label>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
              <div className="field">
                <label>Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
              <button className="btn btn-block" disabled={busy}>
                {busy ? 'Logging in…' : 'Log in'}
              </button>
              <p className="small mt-1" style={{ textAlign: 'right' }}>
                <Link to="/forgot-password">Forgot password?</Link>
              </p>
            </form>
          ) : (
            <OtpLogin onSuccess={go} />
          )}

          <SocialLogin onSuccess={go} />

          <p className="small mt-2">
            New here? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
