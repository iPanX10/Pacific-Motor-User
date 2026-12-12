(function () {
  'use strict';

  const form = document.querySelector('#pm3-admin-loginform');
  const password = form?.querySelector('input[type="password"]');
  if (!form || !password) return;

  const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeOff = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a15.8 15.8 0 0 1-3.1 3.9M6.2 6.3C3.5 8.1 2 12 2 12s3.5 7 10 7a10 10 0 0 0 3.1-.5"/></svg>';

  const wrapper = document.createElement('span');
  wrapper.className = 'pm3-login-password-field';
  password.parentNode.insertBefore(wrapper, password);
  wrapper.appendChild(password);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'pm3-login-password-toggle';
  toggle.setAttribute('aria-label', 'Tampilkan kata sandi');
  toggle.setAttribute('aria-pressed', 'false');
  toggle.title = 'Tampilkan kata sandi';
  toggle.innerHTML = eye;
  wrapper.appendChild(toggle);

  toggle.addEventListener('click', function () {
    const reveal = password.type === 'password';
    password.type = reveal ? 'text' : 'password';
    toggle.setAttribute('aria-label', reveal ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    toggle.setAttribute('aria-pressed', String(reveal));
    toggle.title = reveal ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi';
    toggle.innerHTML = reveal ? eyeOff : eye;
  });
})();
