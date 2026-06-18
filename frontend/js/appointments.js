const appointmentsList = document.querySelector('[data-appointments-list]');
const terminalStatuses = ['completed', 'cancelled', 'no_show'];
const rescheduleModal = document.querySelector('[data-reschedule-modal]');
const rescheduleSummary = document.querySelector('[data-reschedule-summary]');
const rescheduleDateInput = document.querySelector('[data-reschedule-date]');
const rescheduleSlotSelect = document.querySelector('[data-reschedule-slot]');
const saveRescheduleButton = document.querySelector('[data-save-reschedule]');
const closeRescheduleButton = document.querySelector('[data-close-reschedule]');

let appointments = [];
let selectedRescheduleAppointmentId = null;
let availableRescheduleSlots = [];

const showAppointmentMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const statusLabel = (status) => status.replace('_', '-');

const formatDate = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleDateString();
};

const getActionsForStatus = (status) => {
  if (status === 'pending') return ['confirmed', 'cancelled', 'rescheduled', 'no_show'];
  if (status === 'confirmed') return ['completed', 'cancelled', 'rescheduled', 'no_show'];
  if (status === 'rescheduled') return ['confirmed', 'cancelled', 'no_show'];
  return [];
};

const renderAppointments = () => {
  if (!appointmentsList) return;

  if (!appointments.length) {
    appointmentsList.innerHTML = '<tr><td colspan="7">No appointments found.</td></tr>';
    return;
  }

  appointmentsList.innerHTML = appointments
    .map((appointment) => {
      const patient = appointment.patient || {};
      const doctorUser = appointment.doctor?.user || {};
      const actions = getActionsForStatus(appointment.status)
        .map(
          (status) =>
            `<button class="button button-secondary button-small" type="button" data-status="${status}" data-id="${appointment._id}">${statusLabel(status)}</button>`
        )
        .join('');

      return `
        <tr>
          <td>${appointment.appointmentCode || ''}</td>
          <td>${patient.name || ''}<br>${patient.email || ''}</td>
          <td>${doctorUser.name || appointment.service?.name || ''}</td>
          <td>${formatDate(appointment.appointmentDate)}</td>
          <td>${appointment.startTime || ''} - ${appointment.endTime || ''}</td>
          <td>${statusLabel(appointment.status || 'pending')}</td>
          <td>
            <div class="row-actions">
              ${actions || (terminalStatuses.includes(appointment.status) ? 'Final' : '')}
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
};

const loadAppointments = async () => {
  try {
    appointments = await window.MedicalBookingApi.request('/appointments');
    renderAppointments();
  } catch (error) {
    appointmentsList.innerHTML = `<tr><td colspan="7">${error.message}</td></tr>`;
  }
};

const updateAppointmentStatus = async (appointmentId, status) => {
  const payload = { status };

  if (status === 'rescheduled') {
    openRescheduleModal(appointmentId);
    return;
  }

  try {
    await window.MedicalBookingApi.request(`/appointments/${appointmentId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    showAppointmentMessage(`Appointment marked as ${statusLabel(status)}.`, 'success');
    await loadAppointments();
  } catch (error) {
    showAppointmentMessage(error.message);
  }
};

const openRescheduleModal = (appointmentId) => {
  const appointment = appointments.find((item) => item._id === appointmentId);
  if (!appointment || !rescheduleModal) return;

  selectedRescheduleAppointmentId = appointmentId;
  availableRescheduleSlots = [];
  rescheduleDateInput.value = '';
  rescheduleDateInput.min = new Date().toISOString().slice(0, 10);
  rescheduleSlotSelect.disabled = true;
  rescheduleSlotSelect.innerHTML = '<option value="">Select a date first</option>';
  rescheduleSummary.textContent = `Reschedule ${appointment.appointmentCode || 'this appointment'}.`;
  rescheduleModal.classList.add('is-visible');
  rescheduleModal.setAttribute('aria-hidden', 'false');
};

const closeRescheduleModal = () => {
  selectedRescheduleAppointmentId = null;
  availableRescheduleSlots = [];
  rescheduleModal.classList.remove('is-visible');
  rescheduleModal.setAttribute('aria-hidden', 'true');
};

const loadRescheduleSlots = async () => {
  const appointment = appointments.find((item) => item._id === selectedRescheduleAppointmentId);
  const date = rescheduleDateInput.value;
  if (!appointment || !date) return;

  rescheduleSlotSelect.disabled = true;
  rescheduleSlotSelect.innerHTML = '<option value="">Loading slots...</option>';

  try {
    const result = await window.MedicalBookingApi.request(
      `/schedules/available?doctor=${appointment.doctor._id}&date=${date}`
    );
    availableRescheduleSlots = result.slots || [];

    if (!availableRescheduleSlots.length) {
      rescheduleSlotSelect.innerHTML = '<option value="">No available slots</option>';
      return;
    }

    rescheduleSlotSelect.innerHTML = ['<option value="">Select slot</option>']
      .concat(
        availableRescheduleSlots.map(
          (slot, index) => `<option value="${index}">${slot.startTime} - ${slot.endTime}</option>`
        )
      )
      .join('');
    rescheduleSlotSelect.disabled = false;
  } catch (error) {
    rescheduleSummary.textContent = error.message;
  }
};

const saveReschedule = async () => {
  const appointment = appointments.find((item) => item._id === selectedRescheduleAppointmentId);
  const selectedSlot = availableRescheduleSlots[Number(rescheduleSlotSelect.value)];

  if (!appointment || !selectedSlot || !rescheduleDateInput.value) {
    rescheduleSummary.textContent = 'Select a date and available slot first.';
    return;
  }

  try {
    await window.MedicalBookingApi.request(`/appointments/${appointment._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'rescheduled',
        appointmentDate: rescheduleDateInput.value,
        startTime: selectedSlot.startTime,
        schedule: selectedSlot.schedule,
      }),
    });
    closeRescheduleModal();
    showAppointmentMessage('Appointment rescheduled.', 'success');
    await loadAppointments();
  } catch (error) {
    rescheduleSummary.textContent = error.message;
  }
};

if (appointmentsList) {
  appointmentsList.addEventListener('click', (event) => {
    const appointmentId = event.target.dataset.id;
    const status = event.target.dataset.status;
    if (!appointmentId || !status) return;
    updateAppointmentStatus(appointmentId, status);
  });
}

if (rescheduleDateInput) {
  rescheduleDateInput.addEventListener('change', loadRescheduleSlots);
}

if (saveRescheduleButton) {
  saveRescheduleButton.addEventListener('click', saveReschedule);
}

if (closeRescheduleButton) {
  closeRescheduleButton.addEventListener('click', closeRescheduleModal);
}

if (rescheduleModal) {
  rescheduleModal.addEventListener('click', (event) => {
    if (event.target === rescheduleModal) closeRescheduleModal();
  });
}

document.addEventListener('DOMContentLoaded', loadAppointments);
