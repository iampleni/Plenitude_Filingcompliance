import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

/**
 * Two-step mobile OTP login: enter phone → receive code → verify.
 */
export default function OtpLogin({ onSuccess }) {
  const { loginWithToken } = useAuth();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState('phone'); // 'phone' | 'code'
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const requestCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await api('/auth/otp/request', {
        method: 'POST',
        body: { phone },
        auth: false,
      });
      setStage('code');
      setNotice(
        data.debug_code
          ? `Development code: ${data.debug_code}`
          : `We've sent a 6-digit code to ${data.phone}.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('/auth/otp/verify', {
        method: 'POST',
        body: { phone, code },
        auth: false,
      });
      loginWithToken(data.token, data.user);
      onSuccess?.(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setStage('phone');
    setCode('');
    setNotice('');
    setError('');
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-info">{notice}</div>}

      {stage === 'phone' ? (
        <form onSubmit={requestCode}>
          <div className="field">
            <label>Mobile number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98765 43210"
              autoComplete="tel"
              required
            />
          </div>
          <button className="btn btn-block" disabled={busy}>
            {busy ? 'Sending…' : 'Send code'}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyCode}>
          <div className="field">
            <label>Enter the 6-digit code</label>
            <input
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              autoComplete="one-time-code"
              required
            />
          </div>
          <button className="btn btn-block" disabled={busy || code.length !== 6}>
            {busy ? 'Verifying…' : 'Verify & sign in'}
          </button>
          <button type="button" className="btn-ghost btn-block mt-1" onClick={restart}>
            Use a different number
          </button>
        </form>
      )}
    </div>
  );
}
