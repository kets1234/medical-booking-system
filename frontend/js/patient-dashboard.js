const counts = {
  upcoming: document.querySelector('[data-upcoming-count]'),
  total: document.querySelector('[data-total-count]'),
  completed: document.querySelector('[data-completed-count]'),
  pending: document.querySelector('[data-pending-count]'),
};

const recentTable = document.querySelector('[data-recent-appointments]');
const upcomingWidget = document.querySelector('[data-upcoming-widget]');
const doctorSearchInput = document.querySelector('[data-doctor-search]');
const clearDoctorSearchButton = document.querySelector('[data-clear-doctor-search]');
const doctorResults = document.querySelector('[data-doctor-results]');
const appointmentSearchInput = document.querySelector('[data-appointment-search]');
const statusFilter = document.querySelector('[data-status-filter]');
const dateFilter = document.querySelector('[data-date-filter]');
const clearAppointmentFiltersButton = document.querySelector('[data-clear-appointment-filters]');
const appointmentDetails = document.querySelector('[data-appointment-details]');
const prevPageButton = document.querySelector('[data-prev-page]');
const nextPageButton = document.querySelector('[data-next-page]');
const pageInfo = document.querySelector('[data-page-info]');
const cancelModal = document.querySelector('[data-cancel-modal]');
const cancelSummary = document.querySelector('[data-cancel-summary]');
const cancelReasonInput = document.querySelector('[data-cancel-reason]');
const confirmCancelButton = document.querySelector('[data-confirm-cancel]');
const closeCancelModalButton = document.querySelector('[data-close-cancel-modal]');
const rescheduleModal = document.querySelector('[data-reschedule-modal]');
const rescheduleSummary = document.querySelector('[data-reschedule-summary]');
const rescheduleDateInput = document.querySelector('[data-reschedule-date]');
const rescheduleSlotSelect = document.querySelector('[data-reschedule-slot]');
const confirmRescheduleButton = document.querySelector('[data-confirm-reschedule]');
const closeRescheduleModalButton = document.querySelector('[data-close-reschedule-modal]');

let doctors = [];
let allAppointments = [];
let appointmentPage = 1;
let selectedCancelAppointmentId = null;
let selectedRescheduleAppointmentId = null;
let loadedRescheduleSlots = [];
const pageSize = 5;

const formatDate = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleDateString();
};

const statusClass = (status) => `status-pill status-${status || 'pending'}`;

const isUpcoming = (appointment) => {
  const appointmentDate = new Date(appointment.appointmentDate);
  appointmentDate.setHours(23, 59, 59, 999);
  return appointmentDate >= new Date() && !['completed', 'cancelled', 'no_show'].includes(appointment.status);
};

const doctorName = (appointment) => appointment.doctor?.user?.name || 'Doctor';
const serviceName = (appointment) => appointment.service?.name || 'Service';

const renderCounts = (appointments) => {
  const upcoming = appointments.filter(isUpcoming);
  counts.upcoming.textContent = upcoming.length;
  counts.total.textContent = appointments.length;
  counts.completed.textContent = appointments.filter((item) => item.status === 'completed').length;
  counts.pending.textContent = appointments.filter((item) => item.status === 'pending').length;
};

const getFilteredAppointments = () => {
  const query = (appointmentSearchInput?.value || '').trim().toLowerCase();
  const selectedStatus = statusFilter?.value || '';
  const selectedDate = dateFilter?.value || '';

  return allAppointments
    .filter((appointment) => {
      const haystack = [
        appointment.appointmentCode,
        doctorName(appointment),
        serviceName(appointment),
        appointment.status,
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = !query || haystack.includes(query);
      const matchesStatus = !selectedStatus || appointment.status === selectedStatus;
      const matchesDate =
        !selectedDate || new Date(appointment.appointmentDate).toISOString().slice(0, 10) === selectedDate;

      return matchesSearch && matchesStatus && matchesDate;
    })
    .sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate));
};

const renderPagination = (totalItems) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  appointmentPage = Math.min(appointmentPage, totalPages);
  pageInfo.textContent = `Page ${appointmentPage} of ${totalPages}`;
  prevPageButton.disabled = appointmentPage <= 1;
  nextPageButton.disabled = appointmentPage >= totalPages;
};

const renderRecentAppointments = () => {
  const filteredAppointments = getFilteredAppointments();
  const start = (appointmentPage - 1) * pageSize;
  const recent = filteredAppointments.slice(start, start + pageSize);
  renderPagination(filteredAppointments.length);

  if (!recent.length) {
    recentTable.innerHTML = '<tr><td colspan="5">No appointments match your filters.</td></tr>';
    return;
  }

  recentTable.innerHTML = recent
    .map(
      (appointment) => `
        <tr>
          <td>${appointment.appointmentCode || ''}</td>
          <td>${doctorName(appointment)}</td>
          <td>${formatDate(appointment.appointmentDate)} ${appointment.startTime || ''}</td>
          <td><span class="${statusClass(appointment.status)}">${(appointment.status || 'pending').replace('_', ' ')}</span></td>
          <td>
            <div class="row-actions">
              <button class="button button-secondary button-small" type="button" data-view-appointment="${appointment._id}">Details</button>
              ${
                ['pending', 'confirmed', 'rescheduled'].includes(appointment.status)
                  ? `<button class="button button-danger button-small" type="button" data-cancel-appointment="${appointment._id}">Cancel</button>`
                  : ''
              }
              ${
                ['pending', 'confirmed', 'rescheduled'].includes(appointment.status)
                  ? `<button class="button button-secondary button-small" type="button" data-reschedule-appointment="${appointment._id}">Reschedule</button>`
                  : ''
              }
            </div>
          </td>
        </tr>
      `
    )
    .join('');
};

const renderUpcomingWidget = (appointments) => {
  const upcoming = appointments
    .filter(isUpcoming)
    .sort((a, b) => new Date(a.appointmentDate) - new Date(b.appointmentDate))[0];

  if (!upcoming) {
    upcomingWidget.innerHTML = '<p>No upcoming appointment. Book your next visit when ready.</p>';
    return;
  }

  upcomingWidget.innerHTML = `
    <strong>${upcoming.appointmentCode || 'Upcoming appointment'}</strong>
    <p><b>Doctor:</b> ${doctorName(upcoming)}</p>
    <p><b>Service:</b> ${upcoming.service?.name || 'Service'}</p>
    <p><b>Date:</b> ${formatDate(upcoming.appointmentDate)}</p>
    <p><b>Time:</b> ${upcoming.startTime || ''} - ${upcoming.endTime || ''}</p>
    <p><b>Status:</b> ${(upcoming.status || 'pending').replace('_', ' ')}</p>
  `;
};

const showAppointmentDetails = (appointmentId) => {
  const appointment = allAppointments.find((item) => item._id === appointmentId);
  if (!appointment || !appointmentDetails) return;

  appointmentDetails.innerHTML = `
    <strong>${appointment.appointmentCode || 'Appointment details'}</strong>
    <p><b>Doctor:</b> ${doctorName(appointment)}</p>
    <p><b>Service:</b> ${serviceName(appointment)}</p>
    <p><b>Date:</b> ${formatDate(appointment.appointmentDate)}</p>
    <p><b>Time:</b> ${appointment.startTime || ''} - ${appointment.endTime || ''}</p>
    <p><b>Status:</b> ${(appointment.status || 'pending').replace('_', ' ')}</p>
    <p><b>Reason:</b> ${appointment.reason || 'No reason provided.'}</p>
  `;
  appointmentDetails.classList.add('is-visible');
};

const openCancelModal = (appointmentId) => {
  const appointment = allAppointments.find((item) => item._id === appointmentId);
  if (!appointment || !cancelModal) return;

  selectedCancelAppointmentId = appointmentId;
  cancelReasonInput.value = '';
  cancelSummary.textContent = `Cancel ${appointment.appointmentCode || 'this appointment'} with ${doctorName(appointment)} on ${formatDate(appointment.appointmentDate)}?`;
  cancelModal.classList.add('is-visible');
  cancelModal.setAttribute('aria-hidden', 'false');
  cancelReasonInput.focus();
};

const closeCancelModal = () => {
  if (!cancelModal) return;
  selectedCancelAppointmentId = null;
  cancelModal.classList.remove('is-visible');
  cancelModal.setAttribute('aria-hidden', 'true');
};

const cancelSelectedAppointment = async () => {
  const reason = cancelReasonInput.value.trim();

  if (!selectedCancelAppointmentId) return;

  if (!reason) {
    cancelReasonInput.focus();
    return;
  }

  confirmCancelButton.disabled = true;
  confirmCancelButton.textContent = 'Cancelling...';

  try {
    await window.MedicalBookingApi.request(`/appointments/${selectedCancelAppointmentId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'cancelled',
        note: reason,
      }),
    });
    closeCancelModal();
    await loadPatientDashboard();
  } catch (error) {
    cancelSummary.textContent = error.message;
  } finally {
    confirmCancelButton.disabled = false;
    confirmCancelButton.textContent = 'Confirm cancel';
  }
};

const openRescheduleModal = (appointmentId) => {
  const appointment = allAppointments.find((item) => item._id === appointmentId);
  if (!appointment || !rescheduleModal) return;

  selectedRescheduleAppointmentId = appointmentId;
  loadedRescheduleSlots = [];
  rescheduleDateInput.value = '';
  rescheduleDateInput.min = new Date().toISOString().slice(0, 10);
  rescheduleSlotSelect.disabled = true;
  rescheduleSlotSelect.innerHTML = '<option value="">Select a date first</option>';
  rescheduleSummary.textContent = `Reschedule ${appointment.appointmentCode || 'this appointment'} with ${doctorName(appointment)}.`;
  rescheduleModal.classList.add('is-visible');
  rescheduleModal.setAttribute('aria-hidden', 'false');
  rescheduleDateInput.focus();
};

const closeRescheduleModal = () => {
  if (!rescheduleModal) return;
  selectedRescheduleAppointmentId = null;
  loadedRescheduleSlots = [];
  rescheduleModal.classList.remove('is-visible');
  rescheduleModal.setAttribute('aria-hidden', 'true');
};

const loadRescheduleSlots = async () => {
  const appointment = allAppointments.find((item) => item._id === selectedRescheduleAppointmentId);
  const date = rescheduleDateInput.value;

  if (!appointment || !date) {
    rescheduleSlotSelect.disabled = true;
    rescheduleSlotSelect.innerHTML = '<option value="">Select a date first</option>';
    return;
  }

  rescheduleSlotSelect.disabled = true;
  rescheduleSlotSelect.innerHTML = '<option value="">Loading available slots...</option>';

  try {
    const result = await window.MedicalBookingApi.request(
      `/schedules/available?doctor=${appointment.doctor._id}&date=${date}`
    );
    loadedRescheduleSlots = result.slots || [];

    if (!loadedRescheduleSlots.length) {
      rescheduleSlotSelect.innerHTML = '<option value="">No available slots</option>';
      return;
    }

    rescheduleSlotSelect.innerHTML = ['<option value="">Select slot</option>']
      .concat(
        loadedRescheduleSlots.map(
          (slot, index) => `<option value="${index}">${slot.startTime} - ${slot.endTime}</option>`
        )
      )
      .join('');
    rescheduleSlotSelect.disabled = false;
  } catch (error) {
    rescheduleSlotSelect.innerHTML = '<option value="">Unable to load slots</option>';
    rescheduleSummary.textContent = error.message;
  }
};

const saveReschedule = async () => {
  const appointment = allAppointments.find((item) => item._id === selectedRescheduleAppointmentId);
  const selectedSlot = loadedRescheduleSlots[Number(rescheduleSlotSelect.value)];

  if (!appointment || !selectedSlot || !rescheduleDateInput.value) {
    rescheduleSummary.textContent = 'Select a new date and available slot before saving.';
    return;
  }

  confirmRescheduleButton.disabled = true;
  confirmRescheduleButton.textContent = 'Saving...';

  try {
    await window.MedicalBookingApi.request(`/appointments/${appointment._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'rescheduled',
        appointmentDate: rescheduleDateInput.value,
        startTime: selectedSlot.startTime,
        schedule: selectedSlot.schedule,
        note: 'Rescheduled by patient',
      }),
    });
    closeRescheduleModal();
    await loadPatientDashboard();
  } catch (error) {
    rescheduleSummary.textContent = error.message;
  } finally {
    confirmRescheduleButton.disabled = false;
    confirmRescheduleButton.textContent = 'Save reschedule';
  }
};

const doctorNameFromRecord = (doctor) => doctor.user?.name || 'Doctor';

const renderDoctors = () => {
  if (!doctorResults) return;

  const query = (doctorSearchInput?.value || '').trim().toLowerCase();
  const filteredDoctors = doctors.filter((doctor) => {
    const name = doctorNameFromRecord(doctor).toLowerCase();
    const specialization = (doctor.specialization || '').toLowerCase();
    return name.includes(query) || specialization.includes(query);
  });

  if (!filteredDoctors.length) {
    doctorResults.innerHTML = '<p>No doctors match your search.</p>';
    return;
  }

  doctorResults.innerHTML = filteredDoctors
    .map(
      (doctor) => `
        <article class="doctor-card">
          <h3>${doctorNameFromRecord(doctor)}</h3>
          <p><b>Specialization:</b> ${doctor.specialization || 'Not set'}</p>
          <p><b>Experience:</b> ${doctor.experienceYears || 0} years</p>
          <p><b>Fee:</b> ${Number(doctor.consultationFee || 0).toFixed(2)}</p>
          <a class="button button-secondary button-small" href="booking.html">Book appointment</a>
        </article>
      `
    )
    .join('');
};

const loadDoctors = async () => {
  if (!doctorResults) return;

  try {
    doctors = await window.MedicalBookingApi.request('/doctors');
    renderDoctors();
  } catch (error) {
    doctorResults.innerHTML = `<p>${error.message}</p>`;
  }
};

const loadPatientDashboard = async () => {
  try {
    const appointments = await window.MedicalBookingApi.request('/appointments');
    allAppointments = appointments;
    renderCounts(appointments);
    renderRecentAppointments();
    renderUpcomingWidget(appointments);
  } catch (error) {
    recentTable.innerHTML = `<tr><td colspan="5">${error.message}</td></tr>`;
    upcomingWidget.innerHTML = `<p>${error.message}</p>`;
  }
};

if (doctorSearchInput) {
  doctorSearchInput.addEventListener('input', renderDoctors);
}

if (clearDoctorSearchButton) {
  clearDoctorSearchButton.addEventListener('click', () => {
    doctorSearchInput.value = '';
    renderDoctors();
    doctorSearchInput.focus();
  });
}

const resetAppointmentPageAndRender = () => {
  appointmentPage = 1;
  renderRecentAppointments();
};

[appointmentSearchInput, statusFilter, dateFilter].forEach((element) => {
  if (element) {
    element.addEventListener('input', resetAppointmentPageAndRender);
    element.addEventListener('change', resetAppointmentPageAndRender);
  }
});

if (clearAppointmentFiltersButton) {
  clearAppointmentFiltersButton.addEventListener('click', () => {
    appointmentSearchInput.value = '';
    statusFilter.value = '';
    dateFilter.value = '';
    appointmentDetails.classList.remove('is-visible');
    appointmentDetails.innerHTML = '';
    resetAppointmentPageAndRender();
  });
}

if (prevPageButton) {
  prevPageButton.addEventListener('click', () => {
    if (appointmentPage > 1) {
      appointmentPage -= 1;
      renderRecentAppointments();
    }
  });
}

if (nextPageButton) {
  nextPageButton.addEventListener('click', () => {
    appointmentPage += 1;
    renderRecentAppointments();
  });
}

if (recentTable) {
  recentTable.addEventListener('click', (event) => {
    const appointmentId = event.target.dataset.viewAppointment;
    if (appointmentId) showAppointmentDetails(appointmentId);

    const cancelAppointmentId = event.target.dataset.cancelAppointment;
    if (cancelAppointmentId) openCancelModal(cancelAppointmentId);

    const rescheduleAppointmentId = event.target.dataset.rescheduleAppointment;
    if (rescheduleAppointmentId) openRescheduleModal(rescheduleAppointmentId);
  });
}

if (closeCancelModalButton) {
  closeCancelModalButton.addEventListener('click', closeCancelModal);
}

if (confirmCancelButton) {
  confirmCancelButton.addEventListener('click', cancelSelectedAppointment);
}

if (cancelModal) {
  cancelModal.addEventListener('click', (event) => {
    if (event.target === cancelModal) closeCancelModal();
  });
}

if (rescheduleDateInput) {
  rescheduleDateInput.addEventListener('change', loadRescheduleSlots);
}

if (closeRescheduleModalButton) {
  closeRescheduleModalButton.addEventListener('click', closeRescheduleModal);
}

if (confirmRescheduleButton) {
  confirmRescheduleButton.addEventListener('click', saveReschedule);
}

if (rescheduleModal) {
  rescheduleModal.addEventListener('click', (event) => {
    if (event.target === rescheduleModal) closeRescheduleModal();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadPatientDashboard();
  loadDoctors();
});
