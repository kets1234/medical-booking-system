# Patient Mobile Features

## Mobile App

- Patient login through `POST /api/auth/login/patient`.
- Dashboard summary for doctors, appointments, pending appointments, and uploaded documents.
- Doctor list from `GET /api/doctors`.
- Doctor search by name or specialization.
- Appointment status/history from `GET /api/appointments`.
- Cancel appointment with `PATCH /api/appointments/:id/status`.
- Reschedule appointment by finding the first available slot from `GET /api/schedules/available`.
- Upload medical documents with `expo-document-picker` and `POST /api/medical-records/upload`.

## Backend

- `POST /api/medical-records/upload` accepts patient/admin document uploads.
- Patient medical record list is filtered to the logged-in patient.
- Patient reschedule is allowed through the appointment status workflow for the mobile feature set.

## Local API Note

The mobile app currently uses:

```text
http://localhost:5000/api
```

For a physical phone, replace this with the computer LAN IP, for example:

```text
http://192.168.1.20:5000/api
```

