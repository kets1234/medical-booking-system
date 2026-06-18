const roleRedirects = {
  patient: 'patient-dashboard.html',
  doctor: 'doctor-dashboard.html',
  admin: 'admin-dashboard.html',
};

const setMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;

  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const clearMessage = () => {
  const box = document.querySelector('[data-message]');
  if (!box) return;

  box.textContent = '';
  box.className = 'message';
};

const saveSession = ({ token, user }) => {
  localStorage.setItem('medicalBookingToken', token);
  localStorage.setItem('medicalBookingUser', JSON.stringify(user));
};

const getCurrentUser = () => {
  const rawUser = localStorage.getItem('medicalBookingUser');
  return rawUser ? JSON.parse(rawUser) : null;
};

const redirectByRole = (user) => {
  window.location.href = roleRedirects[user.role] || 'index.html';
};

const logout = () => {
  localStorage.removeItem('medicalBookingToken');
  localStorage.removeItem('medicalBookingUser');
  window.location.href = 'login.html';
};

const setupLogin = () => {
  const form = document.querySelector('[data-login-form]');
  if (!form) return;

  let selectedRole = 'patient';
  const roleInput = form.querySelector('[name="role"]');

  document.querySelectorAll('[data-role-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      selectedRole = tab.dataset.roleTab;
      roleInput.value = selectedRole;
      document.querySelectorAll('[data-role-tab]').forEach((item) => item.classList.remove('is-active'));
      tab.classList.add('is-active');
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearMessage();

    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Signing in...';

    try {
      const formData = new FormData(form);
      const data = await window.MedicalBookingApi.request(`/auth/login/${selectedRole}`, {
        method: 'POST',
        body: JSON.stringify({
          email: formData.get('email'),
          password: formData.get('password'),
        }),
      });

      saveSession(data);
      redirectByRole(data.user);
    } catch (error) {
      setMessage(error.message);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Sign in';
    }
  });
};

const setupRegister = () => {
  const form = document.querySelector('[data-register-form]');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearMessage();

    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Creating account...';

    try {
      const formData = new FormData(form);
      const data = await window.MedicalBookingApi.request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });

      saveSession(data);
      redirectByRole(data.user);
    } catch (error) {
      setMessage(error.message);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Create patient account';
    }
  });
};

const setupForgotPassword = () => {
  const form = document.querySelector('[data-forgot-form]');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearMessage();

    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';

    try {
      const formData = new FormData(form);
      await window.MedicalBookingApi.request('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: formData.get('email') }),
      });
      setMessage('Password reset instructions have been sent if the account exists.', 'success');
      form.reset();
    } catch (error) {
      setMessage(error.message);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Send reset link';
    }
  });
};

const setupResetPassword = () => {
  const form = document.querySelector('[data-reset-form]');
  if (!form) return;

  const tokenInput = form.querySelector('[name="token"]');
  tokenInput.value = new URLSearchParams(window.location.search).get('token') || '';

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearMessage();

    const formData = new FormData(form);

    if (formData.get('password') !== formData.get('confirmPassword')) {
      setMessage('Passwords do not match');
      return;
    }

    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Resetting...';

    try {
      const data = await window.MedicalBookingApi.request('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          token: formData.get('token'),
          password: formData.get('password'),
        }),
      });
      saveSession(data);
      redirectByRole(data.user);
    } catch (error) {
      setMessage(error.message);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Reset password';
    }
  });
};

const protectPage = (allowedRoles) => {
  const protectedPage = document.querySelector('[data-protected-page]');
  if (!protectedPage) return;

  const user = getCurrentUser();

  if (!window.MedicalBookingApi.getToken() || !user || !allowedRoles.includes(user.role)) {
    window.location.href = 'login.html';
    return;
  }

  document.querySelectorAll('[data-user-name]').forEach((item) => {
    item.textContent = user.name;
  });
};

document.addEventListener('DOMContentLoaded', () => {
  setupLogin();
  setupRegister();
  setupForgotPassword();
  setupResetPassword();

  document.querySelectorAll('[data-logout]').forEach((button) => {
    button.addEventListener('click', logout);
  });

  const protectedPage = document.querySelector('[data-protected-page]');
  if (protectedPage) {
    protectPage(protectedPage.dataset.protectedPage.split(','));
  }
});

window.MedicalBookingAuth = {
  getCurrentUser,
  logout,
};
