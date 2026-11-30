import React from 'react';

const GOOGLE_SCRIPT_ID = 'google-identity-services';
const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);

  return new Promise((resolve, reject) => {
    const existingScript = document.getElementById(GOOGLE_SCRIPT_ID);
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.google), { once: true });
      existingScript.addEventListener('error', reject, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = GOOGLE_SCRIPT_ID;
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error('Unable to load Google sign-in.'));
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({ onCredential, onError, disabled = false }) {
  const buttonRef = React.useRef(null);
  const isEnabled = import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true';
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const hasValidClientId = Boolean(clientId && /^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId));

  React.useEffect(() => {
    if (!isEnabled || !hasValidClientId || !buttonRef.current || disabled) return undefined;

    let active = true;
    loadGoogleIdentityServices()
      .then((google) => {
        if (!active || !google?.accounts?.id || !buttonRef.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response?.credential) onCredential(response.credential);
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        buttonRef.current.replaceChildren();
        google.accounts.id.renderButton(buttonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: Math.min(buttonRef.current.clientWidth || 320, 400),
        });
      })
      .catch(() => {
        if (active) onError?.('Google sign-in is temporarily unavailable. You can continue with email and password.');
      });

    return () => {
      active = false;
      if (buttonRef.current) buttonRef.current.replaceChildren();
    };
  }, [clientId, disabled, hasValidClientId, isEnabled, onCredential, onError]);

  if (!isEnabled) return null;

  if (!clientId) {
    return (
      <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">
        Google Sign-In is not configured. Set <code>VITE_GOOGLE_CLIENT_ID</code> in the frontend environment.
      </div>
    );
  }

  if (!hasValidClientId) {
    return (
      <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-center text-sm text-rose-900">
        Google Sign-In is unavailable because <code>VITE_GOOGLE_CLIENT_ID</code> is invalid.
      </div>
    );
  }

  return (
    <div
      ref={buttonRef}
      className={`flex min-h-10 w-full justify-center overflow-hidden rounded-lg${disabled ? ' pointer-events-none opacity-60' : ''}`}
      aria-label="Continue with Google"
    />
  );
}
