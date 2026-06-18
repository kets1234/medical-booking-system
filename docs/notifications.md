# Notifications

## Notification Types

- New appointment notification: created when a patient books an appointment.
- Appointment confirmation notification: created when a doctor/admin confirms an appointment.
- Appointment cancellation notification: created when an appointment is cancelled.
- Appointment reminder: created by the admin reminder runner for appointments scheduled tomorrow.
- Push notification: push tokens can be registered and push delivery is queued/logged.
- Email notification: sent through configured SMTP when available.

## API

- `GET /api/notifications`: current user notification inbox. Admins see all.
- `PATCH /api/notifications/:id/read`: marks a notification as read.
- `POST /api/notifications/push-token`: stores a mobile push token for the current user.
- `POST /api/notifications/reminders/run`: admin-only reminder runner.

## Frontend

- `frontend/notifications.html` is the notification center.
- Patient, doctor, and admin dashboards link to notification center.

