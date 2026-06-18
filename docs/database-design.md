# Database Design

## Collections

- users: login identity, role, contact details, password hash
- doctors: doctor profile, specialization, services, consultation fee
- services: bookable medical services
- schedules: doctor availability by day and time
- appointments: booking details, patient, doctor, service, schedule, status
- payments: payment status and method per appointment
- medicalrecords: patient records, notes, attachments, prescriptions, lab requests
- notifications: messages sent to users

## Key Relationships

- User can be a patient, doctor account, or admin.
- Doctor links to a User account and can offer many Services.
- Schedule belongs to one Doctor.
- Appointment links Patient User, Doctor, Service, and optional Schedule.
- Payment belongs to one Appointment and one Patient.
- MedicalRecord belongs to one Patient and may reference a Doctor and Appointment.
- Notification belongs to one User.

