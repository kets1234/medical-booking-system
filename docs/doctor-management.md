# Doctor Management

## Backend

- `Doctor` model stores specialization, license number, profile bio, room, experience, fee, availability, linked services, and linked user account.
- `GET /api/doctors` lists doctors with linked user and service data.
- `GET /api/doctors/:id` returns one doctor profile.
- `POST /api/doctors` creates a doctor profile and linked doctor user account. Admin JWT required.
- `PUT /api/doctors/:id` edits doctor profile and linked user fields. Admin JWT required.
- `DELETE /api/doctors/:id` deletes the doctor profile and disables the linked user account. Admin JWT required.

## Frontend

- `frontend/doctors.html` contains the admin doctor management screen.
- `frontend/js/doctors.js` handles doctor list, add, edit, delete, and profile preview.

