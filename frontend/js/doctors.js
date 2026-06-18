const doctorForm = document.querySelector('[data-doctor-form]');
const doctorList = document.querySelector('[data-doctor-list]');
const formTitle = document.querySelector('[data-form-title]');
const profileBox = document.querySelector('[data-profile-box]');
const cancelEditButton = document.querySelector('[data-cancel-edit]');

let doctors = [];

const showDoctorMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const clearDoctorMessage = () => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = '';
  box.className = 'message';
};

const getDoctorPayload = () => {
  const formData = new FormData(doctorForm);
  const payload = Object.fromEntries(formData.entries());

  payload.experienceYears = Number(payload.experienceYears || 0);
  payload.consultationFee = Number(payload.consultationFee || 0);
  payload.isAvailable = payload.isAvailable === 'true';

  if (!payload.password) {
    delete payload.password;
  }

  return payload;
};

const resetDoctorForm = () => {
  doctorForm.reset();
  doctorForm.elements.id.value = '';
  doctorForm.elements.experienceYears.value = 0;
  doctorForm.elements.consultationFee.value = 0;
  doctorForm.elements.password.required = true;
  formTitle.textContent = 'Add doctor';
  clearDoctorMessage();
};

const renderProfile = (doctor) => {
  const user = doctor.user || {};
  profileBox.innerHTML = `
    <strong>${user.name || 'Doctor profile'}</strong>
    <p><b>Specialization:</b> ${doctor.specialization || 'Not set'}</p>
    <p><b>License:</b> ${doctor.licenseNumber || 'Not set'}</p>
    <p><b>Experience:</b> ${doctor.experienceYears || 0} years</p>
    <p><b>Fee:</b> ${Number(doctor.consultationFee || 0).toFixed(2)}</p>
    <p><b>Room:</b> ${doctor.clinicRoom || 'Not set'}</p>
    <p><b>Bio:</b> ${doctor.bio || 'No profile bio yet.'}</p>
  `;
  profileBox.classList.add('is-visible');
};

const editDoctor = (doctor) => {
  const user = doctor.user || {};
  doctorForm.elements.id.value = doctor._id;
  doctorForm.elements.name.value = user.name || '';
  doctorForm.elements.email.value = user.email || '';
  doctorForm.elements.phone.value = user.phone || '';
  doctorForm.elements.password.value = '';
  doctorForm.elements.password.required = false;
  doctorForm.elements.specialization.value = doctor.specialization || '';
  doctorForm.elements.licenseNumber.value = doctor.licenseNumber || '';
  doctorForm.elements.experienceYears.value = doctor.experienceYears || 0;
  doctorForm.elements.consultationFee.value = doctor.consultationFee || 0;
  doctorForm.elements.clinicRoom.value = doctor.clinicRoom || '';
  doctorForm.elements.bio.value = doctor.bio || '';
  doctorForm.elements.isAvailable.value = String(doctor.isAvailable !== false);
  formTitle.textContent = 'Edit doctor';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const deleteDoctor = async (doctor) => {
  const user = doctor.user || {};
  const confirmed = window.confirm(`Delete ${user.name || 'this doctor'}?`);
  if (!confirmed) return;

  await window.MedicalBookingApi.request(`/doctors/${doctor._id}`, {
    method: 'DELETE',
  });
  await loadDoctors();
};

const renderDoctors = () => {
  if (!doctorList) return;

  if (doctors.length === 0) {
    doctorList.innerHTML = '<tr><td colspan="5">No doctors found.</td></tr>';
    return;
  }

  doctorList.innerHTML = doctors
    .map((doctor) => {
      const user = doctor.user || {};
      return `
        <tr>
          <td>
            <strong>${user.name || 'Unnamed doctor'}</strong><br>
            <span>${doctor.licenseNumber || ''}</span>
          </td>
          <td>${doctor.specialization || 'Not set'}</td>
          <td>${user.email || ''}<br>${user.phone || ''}</td>
          <td>${doctor.isAvailable === false ? 'Unavailable' : 'Available'}</td>
          <td>
            <div class="row-actions">
              <button class="button button-secondary button-small" type="button" data-view="${doctor._id}">Profile</button>
              <button class="button button-secondary button-small" type="button" data-edit="${doctor._id}">Edit</button>
              <button class="button button-danger button-small" type="button" data-delete="${doctor._id}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
};

const loadDoctors = async () => {
  try {
    doctors = await window.MedicalBookingApi.request('/doctors');
    renderDoctors();
  } catch (error) {
    doctorList.innerHTML = `<tr><td colspan="5">${error.message}</td></tr>`;
  }
};

if (doctorForm) {
  doctorForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearDoctorMessage();

    const payload = getDoctorPayload();
    const doctorId = payload.id;
    delete payload.id;

    if (!doctorId && !payload.password) {
      showDoctorMessage('Password is required for new doctor accounts');
      return;
    }

    try {
      const path = doctorId ? `/doctors/${doctorId}` : '/doctors';
      const method = doctorId ? 'PUT' : 'POST';
      await window.MedicalBookingApi.request(path, {
        method,
        body: JSON.stringify(payload),
      });
      resetDoctorForm();
      showDoctorMessage(doctorId ? 'Doctor updated successfully' : 'Doctor added successfully', 'success');
      await loadDoctors();
    } catch (error) {
      showDoctorMessage(error.message);
    }
  });
}

if (doctorList) {
  doctorList.addEventListener('click', async (event) => {
    const viewId = event.target.dataset.view;
    const editId = event.target.dataset.edit;
    const deleteId = event.target.dataset.delete;
    const doctorId = viewId || editId || deleteId;

    if (!doctorId) return;

    const doctor = doctors.find((item) => item._id === doctorId);
    if (!doctor) return;

    if (viewId) renderProfile(doctor);
    if (editId) editDoctor(doctor);
    if (deleteId) {
      try {
        await deleteDoctor(doctor);
      } catch (error) {
        showDoctorMessage(error.message);
      }
    }
  });
}

if (cancelEditButton) {
  cancelEditButton.addEventListener('click', resetDoctorForm);
}

document.addEventListener('DOMContentLoaded', loadDoctors);
