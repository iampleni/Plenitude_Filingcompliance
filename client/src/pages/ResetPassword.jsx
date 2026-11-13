import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError('');
    if (password !== confirm) return setError('The passwords do not match.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, password }, auth: false });
      setDone(true);
      setTimeout(() => navigate('/login', { replace: true }), 1800);
    } catch (err) { setError(err.message || 'This reset link is invalid or has expired.'); }
    finally { setBusy(false); }
  }

  return <div className="container page"><div className="auth-wrap"><div className="card">
    <h2>Create a new password</h2>
    {done ? <div className="alert alert-success">Password reset successfully. Redirecting you to login…</div> : <>
      <p className="muted small mb-2">Choose a strong password with at least 8 characters.</p>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={submit}>
        <div className="field"><label htmlFor="new-password">New password</label><input id="new-password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required /></div>
        <div className="field"><label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required /></div>
        <button className="btn btn-block" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
      </form>
    </>}
    <p className="small mt-2"><Link to="/login">Back to login</Link></p>
  </div></div></div>;
}
