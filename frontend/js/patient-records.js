const patientSearch = document.querySelector('[data-patient-search]');
const patientResults = document.querySelector('[data-patient-results]');
const recordHistory = document.querySelector('[data-record-history]');

let doctorPatients = [];

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '');

const renderPatients = () => {
  const query = (patientSearch.value || '').trim().toLowerCase();
  const filtered = doctorPatients.filter((patient) =>
    `${patient.name || ''} ${patient.email || ''}`.toLowerCase().includes(query)
  );

  if (!filtered.length) {
    patientResults.innerHTML = '<p>No patients found.</p>';
    return;
  }

  patientResults.innerHTML = filtered
    .map(
      (patient) => `
        <article class="doctor-card">
          <h3>${patient.name || 'Patient'}</h3>
          <p>${patient.email || ''}</p>
          <p>${patient.phone || ''}</p>
          <button class="button button-secondary button-small" type="button" data-view-history="${patient._id}">View history</button>
        </article>
      `
    )
    .join('');
};

const loadPatientsFromAppointments = async () => {
  const appointments = await window.MedicalBookingApi.request('/appointments');
  const byId = new Map();
  appointments.forEach((appointment) => {
    if (appointment.patient?._id) byId.set(appointment.patient._id, appointment.patient);
  });
  doctorPatients = Array.from(byId.values());
  renderPatients();
};

const viewHistory = async (patientId) => {
  try {
    const records = await window.MedicalBookingApi.request(`/medical-records?patient=${patientId}`);
    if (!records.length) {
      recordHistory.innerHTML = '<p>No records for this patient yet.</p>';
      return;
    }

    recordHistory.innerHTML = records
      .map(
        (record) => `
          <div>
            <strong>${formatDate(record.createdAt)}</strong>
            <p><b>Diagnosis:</b> ${record.diagnosis || 'None'}</p>
            <p><b>Notes:</b> ${record.notes || 'None'}</p>
            <p><b>Prescription:</b> ${record.prescriptions?.map((item) => item.medication).join(', ') || 'None'}</p>
            <p><b>Lab request:</b> ${record.labRequests?.map((item) => item.testName).join(', ') || 'None'}</p>
          </div>
        `
      )
      .join('');
  } catch (error) {
    recordHistory.innerHTML = `<p>${error.message}</p>`;
  }
};

if (patientSearch) {
  patientSearch.addEventListener('input', renderPatients);
}

if (patientResults) {
  patientResults.addEventListener('click', (event) => {
    const patientId = event.target.dataset.viewHistory;
    if (patientId) viewHistory(patientId);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadPatientsFromAppointments().catch((error) => {
    patientResults.innerHTML = `<p>${error.message}</p>`;
  });
});
