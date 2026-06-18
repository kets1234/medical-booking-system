const patientList = document.querySelector('[data-patient-list]');

let patients = [];

const showPatientMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const renderPatients = () => {
  if (!patients.length) {
    patientList.innerHTML = '<tr><td colspan="5">No patients found.</td></tr>';
    return;
  }

  patientList.innerHTML = patients
    .map(
      (patient) => `
        <tr>
          <td>${patient.name || ''}</td>
          <td>${patient.email || ''}</td>
          <td>${patient.phone || ''}</td>
          <td>${patient.isActive ? 'Active' : 'Inactive'}</td>
          <td>
            <div class="row-actions">
              <button class="button button-secondary button-small" type="button" data-edit="${patient._id}">Edit</button>
              <button class="button button-danger button-small" type="button" data-delete="${patient._id}">Deactivate</button>
            </div>
          </td>
        </tr>
      `
    )
    .join('');
};

const loadPatients = async () => {
  try {
    patients = await window.MedicalBookingApi.request('/users/patients');
    renderPatients();
  } catch (error) {
    patientList.innerHTML = `<tr><td colspan="5">${error.message}</td></tr>`;
  }
};

const editPatient = async (patient) => {
  const name = window.prompt('Patient name', patient.name || '');
  if (!name) return;
  const phone = window.prompt('Phone', patient.phone || '') || '';

  try {
    await window.MedicalBookingApi.request(`/users/patients/${patient._id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, phone }),
    });
    showPatientMessage('Patient updated.', 'success');
    await loadPatients();
  } catch (error) {
    showPatientMessage(error.message);
  }
};

const deactivatePatient = async (patient) => {
  const confirmed = window.confirm(`Deactivate ${patient.name || 'this patient'}?`);
  if (!confirmed) return;

  try {
    await window.MedicalBookingApi.request(`/users/patients/${patient._id}`, {
      method: 'DELETE',
    });
    showPatientMessage('Patient deactivated.', 'success');
    await loadPatients();
  } catch (error) {
    showPatientMessage(error.message);
  }
};

if (patientList) {
  patientList.addEventListener('click', (event) => {
    const editId = event.target.dataset.edit;
    const deleteId = event.target.dataset.delete;
    const patient = patients.find((item) => item._id === (editId || deleteId));
    if (!patient) return;
    if (editId) editPatient(patient);
    if (deleteId) deactivatePatient(patient);
  });
}

document.addEventListener('DOMContentLoaded', loadPatients);
