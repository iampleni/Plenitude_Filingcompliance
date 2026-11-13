import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { requestRegistrationOtp, verifyRegistrationOtp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [otp, setOtp] = useState('');
  const [stage, setStage] = useState('details');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const set = (k) => (e) => setForm((old) => ({ ...old, [k]: e.target.value }));

  const sendOtp = async (e) => {
    e.preventDefault();
    setError(''); setNotice('');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try {
      const result = await requestRegistrationOtp({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      setStage('otp');
      setNotice(result.message || 'Verification code sent.');
      setCooldown(result.resendAfterSeconds || 60);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const verifyOtp = async (e) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!/^\d{6}$/.test(otp)) return setError('Enter the six-digit OTP.');
    setBusy(true);
    try {
      await verifyRegistrationOtp(form.email, otp);
      navigate('/dashboard', { replace: true });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const resendOtp = async () => {
    setError(''); setNotice(''); setBusy(true);
    try {
      const result = await requestRegistrationOtp({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      setOtp(''); setNotice('A new verification code has been sent.');
      setCooldown(result.resendAfterSeconds || 60);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="container page">
      <div className="auth-wrap">
        <div className="card">
          <h2>{stage === 'details' ? 'Create your account' : 'Verify your email'}</h2>
          <p className="muted small mb-2">{stage === 'details' ? 'Start filing in minutes.' : `Enter the six-digit code sent to ${form.email}.`}</p>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {notice && <div className="alert alert-ok" role="status">{notice}</div>}

          {stage === 'details' ? (
            <form onSubmit={sendOtp}>
              <div className="field"><label htmlFor="reg-name">Full name</label><input id="reg-name" autoComplete="name" value={form.name} onChange={set('name')} required maxLength={120} /></div>
              <div className="field"><label htmlFor="reg-email">Email</label><input id="reg-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required maxLength={254} /></div>
              <div className="field"><label htmlFor="reg-phone">Phone (optional)</label><input id="reg-phone" autoComplete="tel" value={form.phone} onChange={set('phone')} maxLength={30} /></div>
              <div className="field"><label htmlFor="reg-password">Password</label><input id="reg-password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required minLength={8} maxLength={128} /></div>
              <div className="field"><label htmlFor="reg-confirm">Confirm password</label><input id="reg-confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required minLength={8} maxLength={128} /></div>
              <button className="btn btn-block" disabled={busy}>{busy ? 'Sending OTP…' : 'Send Email OTP'}</button>
            </form>
          ) : (
            <form onSubmit={verifyOtp}>
              <div className="field"><label htmlFor="reg-otp">Email verification code</label><input id="reg-otp" inputMode="numeric" autoComplete="one-time-code" type="text" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Enter 6-digit OTP" required maxLength={6} pattern="[0-9]{6}" /></div>
              <button className="btn btn-block" disabled={busy || otp.length !== 6}>{busy ? 'Verifying…' : 'Verify Email & Create Account'}</button>
              <p className="small mt-2">Didn't receive the code?{' '}
                <button type="button" className="link-button" onClick={resendOtp} disabled={busy || cooldown > 0}>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}</button>
              </p>
              <button type="button" className="link-button" onClick={() => { setStage('details'); setOtp(''); setError(''); setNotice(''); }}>Change registration details</button>
            </form>
          )}
          <p className="small mt-2">Already registered? <Link to="/login">Log in</Link></p>
        </div>
      </div>
    </div>
  );
}
