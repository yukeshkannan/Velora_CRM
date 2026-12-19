export function initGoogleAuthButton({ elementId, initFlagKey, onSuccess }) {
  let interval = null;

  const renderGoogleButton = () => {
    const targetDiv = document.getElementById(elementId);
    if (!window.google?.accounts?.id || !targetDiv) return;

    if (!window[initFlagKey]) {
      window[initFlagKey] = true;
      const clientId =
        import.meta.env.VITE_GOOGLE_CLIENT_ID ||
        '301285732578-k89hrdj36qar35g0ddgmc5e0sgluuejs.apps.googleusercontent.com';
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: onSuccess,
        auto_select: false,
      });
    }

    targetDiv.innerHTML = '';
    window.google.accounts.id.renderButton(targetDiv, {
      theme: 'outline',
      size: 'large',
      width: 320,
      text: 'continue_with',
      shape: 'rectangular',
    });

    if (interval) {
      clearInterval(interval);
      interval = null;
    }
  };

  renderGoogleButton();
  interval = setInterval(() => {
    if (window.google?.accounts?.id) {
      renderGoogleButton();
    }
  }, 500);

  const timeout = setTimeout(() => {
    if (interval) clearInterval(interval);
  }, 4000);

  return () => {
    if (interval) clearInterval(interval);
    clearTimeout(timeout);
  };
}
