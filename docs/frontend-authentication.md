# Frontend Authentication

## Pages

- `frontend/index.html`: auth entry page.
- `frontend/register.html`: patient registration form.
- `frontend/login.html`: role-specific patient, doctor, and admin login.
- `frontend/forgot-password.html`: password reset request form.
- `frontend/reset-password.html`: password reset form for emailed reset links.
- `frontend/patient-dashboard.html`: patient-only landing page.
- `frontend/doctor-dashboard.html`: doctor-only landing page.
- `frontend/admin-dashboard.html`: admin-only landing page.

## Shared Scripts

- `frontend/js/api.js`: API helper with JWT header support.
- `frontend/js/auth.js`: session storage, auth forms, role redirects, protected page checks, logout.

## Session Storage

- `medicalBookingToken`: JWT from the backend.
- `medicalBookingUser`: current user payload for role routing and dashboard display.

