const todayTable = document.querySelector('[data-today-appointments]');

const setCount = (selector, value) => {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
};

const formatDateKey = (value) => new Date(value).toISOString().slice(0, 10);

const loadDoctorDashboard = async () => {
  try {
    const appointments = await window.MedicalBookingApi.request('/appointments');
    const today = new Date().toISOString().slice(0, 10);
    const todayAppointments = appointments.filter((appointment) => formatDateKey(appointment.appointmentDate) === today);

    setCount('[data-today-count]', todayAppointments.length);
    setCount('[data-pending-count]', appointments.filter((item) => item.status === 'pending').length);
    setCount('[data-confirmed-count]', appointments.filter((item) => item.status === 'confirmed').length);
    setCount('[data-completed-count]', appointments.filter((item) => item.status === 'completed').length);

    if (!todayAppointments.length) {
      todayTable.innerHTML = '<tr><td colspan="5">No appointments today.</td></tr>';
      return;
    }

    todayTable.innerHTML = todayAppointments
      .map(
        (appointment) => `
          <tr>
            <td>${appointment.appointmentCode || ''}</td>
            <td>${appointment.patient?.name || ''}</td>
            <td>${appointment.service?.name || ''}</td>
            <td>${appointment.startTime || ''} - ${appointment.endTime || ''}</td>
            <td>${(appointment.status || '').replace('_', ' ')}</td>
          </tr>
        `
      )
      .join('');
  } catch (error) {
    todayTable.innerHTML = `<tr><td colspan="5">${error.message}</td></tr>`;
  }
};

document.addEventListener('DOMContentLoaded', loadDoctorDashboard);
