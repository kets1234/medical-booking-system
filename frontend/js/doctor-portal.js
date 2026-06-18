const doctorAppointmentsList = document.querySelector('[data-appointments-list]');
const patientProfileBox = document.querySelector('[data-patient-profile]');
const patientHistoryBox = document.querySelector('[data-patient-history]');

let doctorAppointments = [];

const showDoctorMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '');

const statusActions = (appointment) => {
  if (appointment.status === 'pending') return ['confirmed', 'cancelled', 'no_show'];
  if (appointment.status === 'confirmed') return ['completed', 'cancelled', 'no_show'];
  if (appointment.status === 'rescheduled') return ['confirmed', 'cancelled', 'no_show'];
  return [];
};

const renderDoctorAppointments = () => {
  if (!doctorAppointments.length) {
    doctorAppointmentsList.innerHTML = '<tr><td colspan="7">No appointments found.</td></tr>';
    return;
  }

  doctorAppointmentsList.innerHTML = doctorAppointments
    .map((appointment) => {
      const actions = statusActions(appointment)
        .map(
          (status) =>
            `<button class="button button-secondary button-small" type="button" data-status="${status}" data-id="${appointment._id}">${status.replace('_', ' ')}</button>`
        )
        .join('');

      return `
        <tr>
          <td>${appointment.appointmentCode || ''}</td>
          <td>${appointment.patient?.name || ''}<br>${appointment.patient?.email || ''}</td>
          <td>${appointment.service?.name || ''}</td>
          <td>${formatDate(appointment.appointmentDate)}</td>
          <td>${appointment.startTime || ''} - ${appointment.endTime || ''}</td>
          <td>${(appointment.status || '').replace('_', ' ')}</td>
          <td>
            <div class="row-actions">
              <button class="button button-secondary button-small" type="button" data-profile="${appointment._id}">Profile</button>
              <button class="button button-secondary button-small" type="button" data-history="${appointment._id}">History</button>
              <button class="button button-secondary button-small" type="button" data-record="${appointment._id}">Add Record</button>
              ${actions || 'Final'}
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
};

const loadDoctorAppointments = async () => {
  try {
    doctorAppointments = await window.MedicalBookingApi.request('/appointments');
    renderDoctorAppointments();
  } catch (error) {
    doctorAppointmentsList.innerHTML = `<tr><td colspan="7">${error.message}</td></tr>`;
  }
};

const selectedAppointment = (id) => doctorAppointments.find((appointment) => appointment._id === id);

const showPatientProfile = (appointment) => {
  const patient = appointment.patient || {};
  patientProfileBox.innerHTML = `
    <strong>${patient.name || 'Patient profile'}</strong>
    <p><b>Email:</b> ${patient.email || ''}</p>
    <p><b>Phone:</b> ${patient.phone || ''}</p>
    <p><b>Gender:</b> ${patient.gender || 'Not set'}</p>
    <p><b>Address:</b> ${patient.address || 'Not set'}</p>
  `;
  patientProfileBox.classList.add('is-visible');
};

const showPatientHistory = async (appointment) => {
  try {
    const records = await window.MedicalBookingApi.request(`/medical-records?patient=${appointment.patient._id}`);
    if (!records.length) {
      patientHistoryBox.innerHTML = '<p>No patient history yet.</p>';
    } else {
      patientHistoryBox.innerHTML = records
        .map(
          (record) => `
            <div>
              <strong>${formatDate(record.createdAt)}</strong>
              <p><b>Diagnosis:</b> ${record.diagnosis || 'None'}</p>
              <p><b>Notes:</b> ${record.notes || 'None'}</p>
              <p><b>Prescription:</b> ${record.prescriptions?.map((item) => item.medication).join(', ') || 'None'}</p>
              <p><b>Lab:</b> ${record.labRequests?.map((item) => item.testName).join(', ') || 'None'}</p>
            </div>
          `
        )
        .join('');
    }
    patientHistoryBox.classList.add('is-visible');
  } catch (error) {
    showDoctorMessage(error.message);
  }
};

const addConsultationRecord = async (appointment) => {
  const notes = window.prompt('Consultation notes');
  if (notes === null) return;
  const diagnosis = window.prompt('Diagnosis') || '';
  const prescription = window.prompt('Prescription / medication') || '';
  const labRequest = window.prompt('Lab request') || '';

  try {
    await window.MedicalBookingApi.request('/medical-records', {
      method: 'POST',
      body: JSON.stringify({
        patient: appointment.patient._id,
        appointment: appointment._id,
        notes,
        diagnosis,
        prescription,
        labRequest,
      }),
    });
    showDoctorMessage('Medical record added.', 'success');
    await showPatientHistory(appointment);
  } catch (error) {
    showDoctorMessage(error.message);
  }
};

const updateStatus = async (appointment, status) => {
  try {
    await window.MedicalBookingApi.request(`/appointments/${appointment._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note: `Marked ${status} by doctor` }),
    });
    showDoctorMessage(`Appointment marked ${status}.`, 'success');
    await loadDoctorAppointments();
  } catch (error) {
    showDoctorMessage(error.message);
  }
};

if (doctorAppointmentsList) {
  doctorAppointmentsList.addEventListener('click', async (event) => {
    const id = event.target.dataset.profile || event.target.dataset.history || event.target.dataset.record || event.target.dataset.id;
    if (!id) return;
    const appointment = selectedAppointment(id);
    if (!appointment) return;

    if (event.target.dataset.profile) showPatientProfile(appointment);
    if (event.target.dataset.history) await showPatientHistory(appointment);
    if (event.target.dataset.record) await addConsultationRecord(appointment);
    if (event.target.dataset.status) await updateStatus(appointment, event.target.dataset.status);
  });
}

document.addEventListener('DOMContentLoaded', loadDoctorAppointments);
