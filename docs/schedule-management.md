# Schedule Management

## Backend

- `Schedule` stores doctor, day of week, start/end time, slot duration, max appointments per slot, and active status.
- `POST /api/schedules` creates available doctor days and time slots. Admin JWT required.
- `PUT /api/schedules/:id` edits schedule rules. Admin JWT required.
- `DELETE /api/schedules/:id` deletes a schedule. Admin JWT required.
- `GET /api/schedules` lists schedules.
- `GET /api/schedules/available?doctor=<id>&date=<yyyy-mm-dd>` returns open slots for a doctor on a date.

## Double Booking Rules

- Active schedules for the same doctor and weekday cannot overlap.
- Appointments must match an active schedule for that doctor and weekday.
- Appointments cannot reuse the same doctor, date, and start time unless the existing appointment is cancelled or marked no-show.

## Frontend

- `frontend/schedules.html` is the admin schedule management page.
- `frontend/js/schedules.js` handles create, edit, delete, list, and available-slot lookup.

