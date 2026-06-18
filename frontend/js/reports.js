const performanceTable = document.querySelector('[data-doctor-performance]');
const refreshReportsButton = document.querySelector('[data-refresh-reports]');

const setReportValue = (selector, value) => {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
};

const renderDoctorPerformance = (rows) => {
  if (!rows.length) {
    performanceTable.innerHTML = '<tr><td colspan="7">No doctor performance data yet.</td></tr>';
    return;
  }

  performanceTable.innerHTML = rows
    .map(
      (row) => `
        <tr>
          <td>${row.name}</td>
          <td>${row.specialization || ''}</td>
          <td>${row.total}</td>
          <td>${row.completed}</td>
          <td>${row.cancelled}</td>
          <td>${row.noShow}</td>
          <td>${row.completionRate}%</td>
        </tr>
      `
    )
    .join('');
};

const loadReports = async () => {
  try {
    const report = await window.MedicalBookingApi.request('/reports/analytics');
    setReportValue('[data-total-appointments]', report.totalAppointments || 0);
    setReportValue('[data-today-appointments]', report.todayAppointments || 0);
    setReportValue('[data-completed-appointments]', report.completedAppointments || 0);
    setReportValue('[data-cancelled-appointments]', report.cancelledAppointments || 0);
    setReportValue('[data-no-show-appointments]', report.noShowAppointments || 0);
    renderDoctorPerformance(report.doctorPerformance || []);
  } catch (error) {
    performanceTable.innerHTML = `<tr><td colspan="7">${error.message}</td></tr>`;
  }
};

if (refreshReportsButton) {
  refreshReportsButton.addEventListener('click', loadReports);
}

document.addEventListener('DOMContentLoaded', loadReports);
