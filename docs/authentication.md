# Authentication

## Public Endpoints

- `POST /api/auth/register`: patient registration. Public sign-up always creates a patient account.
- `POST /api/auth/login`: general login for any active role.
- `POST /api/auth/login/patient`: patient-only login.
- `POST /api/auth/login/doctor`: doctor-only login.
- `POST /api/auth/login/admin`: admin-only login.
- `POST /api/auth/forgot-password`: sends a 15-minute password reset link.
- `POST /api/auth/reset-password`: resets password with a valid reset token.

## Protected Endpoints

- `GET /api/auth/me`: validates JWT and returns the current user.
- `GET /api/auth/patient-only`: patient role check example.
- `GET /api/auth/doctor-only`: doctor role check example.
- `GET /api/auth/admin-only`: admin role check example.

## JWT

Clients must send protected requests with:

```text
Authorization: Bearer <token>
```

