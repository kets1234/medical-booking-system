# Appointment Status Workflow

## Statuses

- `pending`: default status when a patient books an appointment.
- `confirmed`: doctor or admin accepts the appointment.
- `completed`: doctor or admin marks the visit finished.
- `cancelled`: patient, doctor, or admin cancels before final completion.
- `rescheduled`: doctor or admin moves the appointment to another valid schedule slot.
- `no_show`: doctor or admin marks the patient absent.

## Main Workflow

```text
Pending -> Confirmed -> Completed
```

## Side Paths

- `pending -> cancelled`
- `pending -> rescheduled`
- `pending -> no_show`
- `confirmed -> cancelled`
- `confirmed -> rescheduled`
- `confirmed -> no_show`
- `rescheduled -> confirmed`
- `rescheduled -> cancelled`
- `rescheduled -> no_show`

Final statuses are `completed`, `cancelled`, and `no_show`.

## API

- `PATCH /api/appointments/:id/status`

Body:

```json
{
  "status": "confirmed",
  "note": "Optional note"
}
```

Reschedule body:

```json
{
  "status": "rescheduled",
  "schedule": "scheduleId",
  "appointmentDate": "2026-06-19",
  "startTime": "09:00"
}
```

