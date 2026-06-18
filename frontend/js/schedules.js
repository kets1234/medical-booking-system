const scheduleForm = document.querySelector('[data-schedule-form]');
const scheduleList = document.querySelector('[data-schedule-list]');
const availabilityForm = document.querySelector('[data-availability-form]');
const availableBox = document.querySelector('[data-available-box]');
const scheduleFormTitle = document.querySelector('[data-form-title]');
const cancelScheduleEditButton = document.querySelector('[data-cancel-edit]');

let doctors = [];
let schedules = [];

const showScheduleMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const clearScheduleMessage = () => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = '';
  box.className = 'message';
};

const formatDoctorName = (doctor) => {
  const user = doctor?.user || {};
  return user.name || 'Unnamed doctor';
};

const renderDoctorOptions = () => {
  const options = ['<option value="">Select doctor</option>']
    .concat(doctors.map((doctor) => `<option value="${doctor._id}">${formatDoctorName(doctor)}</option>`))
    .join('');

  scheduleForm.elements.doctor.innerHTML = options;
  availabilityForm.elements.doctor.innerHTML = options;
};

const loadDoctors = async () => {
  doctors = await window.MedicalBookingApi.request('/doctors');
  renderDoctorOptions();
};

const resetScheduleForm = () => {
  scheduleForm.reset();
  scheduleForm.elements.id.value = '';
  scheduleForm.elements.slotMinutes.value = 30;
  scheduleFormTitle.textContent = 'Set schedule';
  clearScheduleMessage();
};

const getSchedulePayload = () => {
  const formData = new FormData(scheduleForm);
  const payload = Object.fromEntries(formData.entries());
  payload.slotMinutes = Number(payload.slotMinutes || 30);
  payload.isActive = payload.isActive === 'true';
  return payload;
};

const renderSchedules = () => {
  if (!schedules.length) {
    scheduleList.innerHTML = '<tr><td colspan="5">No schedules found.</td></tr>';
    return;
  }

  scheduleList.innerHTML = schedules
    .map((schedule) => {
      const doctor = schedule.doctor || {};
      return `
        <tr>
          <td>${formatDoctorName(doctor)}</td>
          <td>${schedule.dayOfWeek}</td>
          <td>${schedule.startTime} - ${schedule.endTime}<br>${schedule.slotMinutes} minute slots</td>
          <td>${schedule.isActive ? 'Active' : 'Inactive'}</td>
          <td>
            <div class="row-actions">
              <button class="button button-secondary button-small" type="button" data-edit="${schedule._id}">Edit</button>
              <button class="button button-danger button-small" type="button" data-delete="${schedule._id}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
};

const loadSchedules = async () => {
  try {
    schedules = await window.MedicalBookingApi.request('/schedules');
    renderSchedules();
  } catch (error) {
    scheduleList.innerHTML = `<tr><td colspan="5">${error.message}</td></tr>`;
  }
};

const editSchedule = (schedule) => {
  scheduleForm.elements.id.value = schedule._id;
  scheduleForm.elements.doctor.value = schedule.doctor?._id || schedule.doctor || '';
  scheduleForm.elements.dayOfWeek.value = schedule.dayOfWeek;
  scheduleForm.elements.startTime.value = schedule.startTime;
  scheduleForm.elements.endTime.value = schedule.endTime;
  scheduleForm.elements.slotMinutes.value = schedule.slotMinutes;
  scheduleForm.elements.isActive.value = String(schedule.isActive);
  scheduleFormTitle.textContent = 'Edit schedule';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const deleteSchedule = async (schedule) => {
  const confirmed = window.confirm(`Delete ${schedule.dayOfWeek} ${schedule.startTime} schedule?`);
  if (!confirmed) return;
  await window.MedicalBookingApi.request(`/schedules/${schedule._id}`, { method: 'DELETE' });
  await loadSchedules();
};

if (scheduleForm) {
  scheduleForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearScheduleMessage();

    const payload = getSchedulePayload();
    const scheduleId = payload.id;
    delete payload.id;

    try {
      await window.MedicalBookingApi.request(scheduleId ? `/schedules/${scheduleId}` : '/schedules', {
        method: scheduleId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      resetScheduleForm();
      showScheduleMessage(scheduleId ? 'Schedule updated successfully' : 'Schedule added successfully', 'success');
      await loadSchedules();
    } catch (error) {
      showScheduleMessage(error.message);
    }
  });
}

if (scheduleList) {
  scheduleList.addEventListener('click', async (event) => {
    const editId = event.target.dataset.edit;
    const deleteId = event.target.dataset.delete;
    const scheduleId = editId || deleteId;
    if (!scheduleId) return;

    const schedule = schedules.find((item) => item._id === scheduleId);
    if (!schedule) return;

    if (editId) editSchedule(schedule);
    if (deleteId) {
      try {
        await deleteSchedule(schedule);
      } catch (error) {
        showScheduleMessage(error.message);
      }
    }
  });
}

if (availabilityForm) {
  availabilityForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(availabilityForm);
    const doctor = formData.get('doctor');
    const date = formData.get('date');

    try {
      const result = await window.MedicalBookingApi.request(`/schedules/available?doctor=${doctor}&date=${date}`);
      const slotText = result.slots.length
        ? result.slots.map((slot) => `${slot.startTime} - ${slot.endTime}`).join(', ')
        : 'No available slots for this date.';
      availableBox.innerHTML = `<strong>${result.dayOfWeek}</strong><p>${slotText}</p>`;
      availableBox.classList.add('is-visible');
    } catch (error) {
      availableBox.innerHTML = `<strong>Error</strong><p>${error.message}</p>`;
      availableBox.classList.add('is-visible');
    }
  });
}

if (cancelScheduleEditButton) {
  cancelScheduleEditButton.addEventListener('click', resetScheduleForm);
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadDoctors();
  await loadSchedules();
});
