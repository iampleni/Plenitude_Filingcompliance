import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError(''); setMessage(''); setBusy(true);
    try {
      const data = await api('/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
      setMessage(data.message);
    } catch (err) { setError(err.message || 'Unable to process your request.'); }
    finally { setBusy(false); }
  }

  return <div className="container page"><div className="auth-wrap"><div className="card">
    <h2>Forgot password?</h2>
    <p className="muted small mb-2">Enter the email address registered with Plenitude Filingcompliance. We will send a secure reset link if an account exists.</p>
    {error && <div className="alert alert-error">{error}</div>}
    {message && <div className="alert alert-success" role="status">{message}</div>}
    <form onSubmit={submit}>
      <div className="field"><label htmlFor="reset-email">Registered email</label><input id="reset-email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></div>
      <button className="btn btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
    </form>
    <p className="small mt-2"><Link to="/login">Back to login</Link></p>
  </div></div></div>;
}
