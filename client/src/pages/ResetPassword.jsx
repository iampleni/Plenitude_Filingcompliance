import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api('/auth/reset-password', {
        method: 'POST',
        body: { token, password },
        auth: false,
      });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container page">
      <div className="auth-wrap">
        <div className="card">
          <h2>Choose a new password</h2>

          {!token ? (
            <>
              <div className="alert alert-error">
                This link is missing its reset token. Please request a new link.
              </div>
              <Link to="/forgot-password" className="btn btn-block">Request a new link</Link>
            </>
          ) : done ? (
            <>
              <div className="alert alert-ok">Your password has been updated.</div>
              <Link to="/login" className="btn btn-block">Go to login</Link>
            </>
          ) : (
            <>
              <p className="muted small mb-2">Enter a new password for your account.</p>
              {error && <div className="alert alert-error">{error}</div>}
              <form onSubmit={submit}>
                <div className="field">
                  <label>New password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </div>
                <div className="field">
                  <label>Confirm new password</label>
                  <input
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </div>
                <button className="btn btn-block" disabled={busy}>
                  {busy ? 'Updating…' : 'Update password'}
                </button>
              </form>
            </>
          )}

          <p className="small mt-2">
            <Link to="/login">← Back to login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
