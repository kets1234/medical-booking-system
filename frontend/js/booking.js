const bookingForm = document.querySelector('[data-booking-form]');
const bookingSummary = document.querySelector('[data-booking-summary]');

let bookingDoctors = [];
let bookingServices = [];
let availableSlots = [];

const showBookingMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const clearBookingMessage = () => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = '';
  box.className = 'message';
};

const doctorName = (doctor) => doctor?.user?.name || 'Unnamed doctor';

const renderBookingSummary = () => {
  if (!bookingSummary || !bookingForm) return;

  const doctor = bookingDoctors.find((item) => item._id === bookingForm.elements.doctor.value);
  const service = bookingServices.find((item) => item._id === bookingForm.elements.service.value);
  const selectedSlot = availableSlots.find((slot) => slot.schedule === bookingForm.elements.schedule.value);

  bookingSummary.innerHTML = `
    <p><b>Doctor:</b> ${doctor ? doctorName(doctor) : 'Not selected'}</p>
    <p><b>Service:</b> ${service ? service.name : 'Not selected'}</p>
    <p><b>Date:</b> ${bookingForm.elements.appointmentDate.value || 'Not selected'}</p>
    <p><b>Time:</b> ${selectedSlot ? `${selectedSlot.startTime} - ${selectedSlot.endTime}` : 'Not selected'}</p>
  `;
};

const loadBookingDoctors = async () => {
  bookingDoctors = await window.MedicalBookingApi.request('/doctors');
  bookingForm.elements.doctor.innerHTML = ['<option value="">Select doctor</option>']
    .concat(
      bookingDoctors.map(
        (doctor) => `<option value="${doctor._id}">${doctorName(doctor)} - ${doctor.specialization}</option>`
      )
    )
    .join('');
};

const loadBookingServices = async () => {
  bookingServices = await window.MedicalBookingApi.request('/services');
  const activeServices = bookingServices.filter((service) => service.isActive !== false);
  bookingForm.elements.service.innerHTML = ['<option value="">Select service</option>']
    .concat(
      activeServices.map(
        (service) =>
          `<option value="${service._id}">${service.name} - ${Number(service.price || 0).toFixed(2)}</option>`
      )
    )
    .join('');
};

const loadAvailableSlots = async () => {
  const doctor = bookingForm.elements.doctor.value;
  const date = bookingForm.elements.appointmentDate.value;
  const slotSelect = bookingForm.elements.schedule;
  bookingForm.elements.startTime.value = '';

  if (!doctor || !date) {
    slotSelect.disabled = true;
    slotSelect.innerHTML = '<option value="">Select doctor and date first</option>';
    renderBookingSummary();
    return;
  }

  slotSelect.disabled = true;
  slotSelect.innerHTML = '<option value="">Loading slots...</option>';

  try {
    const result = await window.MedicalBookingApi.request(`/schedules/available?doctor=${doctor}&date=${date}`);
    availableSlots = result.slots || [];

    if (!availableSlots.length) {
      slotSelect.innerHTML = '<option value="">No available slots</option>';
      renderBookingSummary();
      return;
    }

    slotSelect.innerHTML = ['<option value="">Select time slot</option>']
      .concat(
        availableSlots.map(
          (slot) => `<option value="${slot.schedule}" data-start-time="${slot.startTime}">${slot.startTime} - ${slot.endTime}</option>`
        )
      )
      .join('');
    slotSelect.disabled = false;
  } catch (error) {
    slotSelect.innerHTML = '<option value="">Unable to load slots</option>';
    showBookingMessage(error.message);
  }

  renderBookingSummary();
};

if (bookingForm) {
  document.addEventListener('DOMContentLoaded', async () => {
    const today = new Date().toISOString().slice(0, 10);
    bookingForm.elements.appointmentDate.min = today;
    await Promise.all([loadBookingDoctors(), loadBookingServices()]);
    renderBookingSummary();
  });

  bookingForm.elements.doctor.addEventListener('change', loadAvailableSlots);
  bookingForm.elements.appointmentDate.addEventListener('change', loadAvailableSlots);
  bookingForm.elements.service.addEventListener('change', renderBookingSummary);
  bookingForm.elements.schedule.addEventListener('change', () => {
    const selected = bookingForm.elements.schedule.selectedOptions[0];
    bookingForm.elements.startTime.value = selected?.dataset.startTime || '';
    renderBookingSummary();
  });

  bookingForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearBookingMessage();

    const formData = new FormData(bookingForm);
    const payload = Object.fromEntries(formData.entries());

    if (!payload.startTime) {
      showBookingMessage('Please select an available time slot');
      return;
    }

    try {
      const appointment = await window.MedicalBookingApi.request('/appointments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      showBookingMessage(`Appointment booked. Your code is ${appointment.appointmentCode}.`, 'success');
      bookingSummary.innerHTML = `
        <strong>Appointment booked</strong>
        <p><b>Appointment code:</b> ${appointment.appointmentCode}</p>
        <p><b>Status:</b> ${appointment.status}</p>
      `;
      bookingForm.reset();
      bookingForm.elements.schedule.disabled = true;
      bookingForm.elements.schedule.innerHTML = '<option value="">Select doctor and date first</option>';
    } catch (error) {
      showBookingMessage(error.message);
    }
  });
}
