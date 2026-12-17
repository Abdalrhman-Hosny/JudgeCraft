// Hides the page until the server confirms an admin session. The real protection is server-side on every API call.
document.documentElement.style.visibility = 'hidden';
fetch('/api/v1/auth/me', { credentials: 'same-origin' })
  .then((r) => (r.ok ? r.json() : Promise.reject()))
  .then((me) => { if (me.user.role === 'student') throw 0; document.documentElement.style.visibility = ''; })
  .catch(() => { location.replace('/admin/login-page/'); });
