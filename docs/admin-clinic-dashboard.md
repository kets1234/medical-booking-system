# Admin / Clinic Dashboard

## Dashboard

- Admin dashboard shows total appointments, pending, confirmed, completed, patients, and doctors.
- Admin dashboard links to doctors, schedules, appointments, patients, and reports.

## Appointment Workflow

- `appointments.html` lists all appointments for admins.
- Admin can confirm, cancel, reschedule, mark no-show, and mark completed.
- Reschedule uses available schedule slots from `/api/schedules/available`.

## Patient Management

- `patients.html` lists patient accounts.
- Admin can edit patient name and phone.
- Admin can deactivate patient accounts.

## API

- `GET /api/reports/overview`
- `GET /api/users/patients`
- `PUT /api/users/patients/:id`
- `DELETE /api/users/patients/:id`

