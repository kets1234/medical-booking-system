const historyList = document.querySelector('[data-appointment-history]');

const formatDate = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleDateString();
};

const loadAppointmentHistory = async () => {
  if (!historyList) return;

  try {
    const appointments = await window.MedicalBookingApi.request('/appointments');

    if (!appointments.length) {
      historyList.innerHTML = '<tr><td colspan="6">No appointments yet.</td></tr>';
      return;
    }

    historyList.innerHTML = appointments
      .map((appointment) => {
        const doctorUser = appointment.doctor?.user || {};
        return `
          <tr>
            <td>${appointment.appointmentCode || ''}</td>
            <td>${doctorUser.name || 'Doctor'}</td>
            <td>${appointment.service?.name || ''}</td>
            <td>${formatDate(appointment.appointmentDate)}</td>
            <td>${appointment.startTime || ''}</td>
            <td>${appointment.status || ''}</td>
          </tr>
        `;
      })
      .join('');
  } catch (error) {
    historyList.innerHTML = `<tr><td colspan="6">${error.message}</td></tr>`;
  }
};

document.addEventListener('DOMContentLoaded', loadAppointmentHistory);
