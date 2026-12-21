import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

/**
 * "Continue with Google / Facebook" buttons.
 * Only renders when the server reports a provider as configured, so it is
 * invisible until you add GOOGLE_CLIENT_ID / FACEBOOK_APP_ID.
 */
export default function SocialLogin({ onSuccess }) {
  const { loginWithToken } = useAuth();
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const googleRef = useRef(null);

  useEffect(() => {
    api('/auth/oauth/config', { auth: false })
      .then(setConfig)
      .catch(() => setConfig({ google: false, facebook: false }));
  }, []);

  // Google Identity Services
  useEffect(() => {
    if (!config?.google) return undefined;
    const clientId = config.google_client_id;

    const handleCredential = async (response) => {
      try {
        const data = await api('/auth/oauth/google', {
          method: 'POST',
          body: { credential: response.credential },
          auth: false,
        });
        loginWithToken(data.token, data.user);
        onSuccess?.(data.user);
      } catch (e) {
        setError(e.message);
      }
    };

    const render = () => {
      if (!window.google?.accounts?.id || !googleRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredential,
      });
      window.google.accounts.id.renderButton(googleRef.current, {
        theme: 'outline',
        size: 'large',
        width: 320,
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      render();
      return undefined;
    }

    let script = document.getElementById('gsi-client');
    if (!script) {
      script = document.createElement('script');
      script.id = 'gsi-client';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }
    script.addEventListener('load', render);
    return () => script.removeEventListener('load', render);
  }, [config, loginWithToken, onSuccess]);

  // Facebook SDK
  useEffect(() => {
    if (!config?.facebook) return;
    window.fbAsyncInit = () => {
      window.FB.init({
        appId: config.facebook_app_id,
        cookie: true,
        xfbml: false,
        version: 'v19.0',
      });
    };
    if (window.FB) {
      window.fbAsyncInit();
      return;
    }
    if (document.getElementById('facebook-jssdk')) return;
    const s = document.createElement('script');
    s.id = 'facebook-jssdk';
    s.src = 'https://connect.facebook.net/en_US/sdk.js';
    s.async = true;
    s.defer = true;
    document.body.appendChild(s);
  }, [config]);

  const loginFacebook = () => {
    setError('');
    if (!window.FB) {
      setError('Facebook is still loading — please try again in a moment.');
      return;
    }
    window.FB.login(
      async (response) => {
        if (!response.authResponse) return;
        try {
          const data = await api('/auth/oauth/facebook', {
            method: 'POST',
            body: { access_token: response.authResponse.accessToken },
            auth: false,
          });
          loginWithToken(data.token, data.user);
          onSuccess?.(data.user);
        } catch (e) {
          setError(e.message);
        }
      },
      { scope: 'email,public_profile' }
    );
  };

  if (!config || (!config.google && !config.facebook)) return null;

  return (
    <div className="social-login">
      {error && <div className="alert alert-error">{error}</div>}
      <div className="divider"><span>or continue with</span></div>
      {config.google && <div className="google-btn-wrap" ref={googleRef} />}
      {config.facebook && (
        <button type="button" className="btn social-btn social-fb" onClick={loginFacebook}>
          Continue with Facebook
        </button>
      )}
    </div>
  );
}
