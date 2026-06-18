let dashboardData = null;

const setText = (selector, value) => {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
};

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '');

const formatTime = (value) => value || '';

const emptyState = (text) => `<div class="empty-state">${text}</div>`;

const formatDateInput = (date) => date.toISOString().slice(0, 10);

const setDefaultExportRange = () => {
  const endInput = document.querySelector('[data-export-end]');
  const startInput = document.querySelector('[data-export-start]');
  if (!startInput || !endInput) return;

  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - 6);
  startInput.value = formatDateInput(start);
  endInput.value = formatDateInput(today);
};

const renderLineChart = (series) => {
  const chart = document.querySelector('[data-line-chart]');
  if (!chart) return;

  if (!series.length) {
    chart.innerHTML = emptyState('No appointment data yet.');
    return;
  }

  const maxValue = Math.max(1, ...series.map((item) => item.total));
  chart.innerHTML = `
    <div class="chart-bars">
      ${series
        .map(
          (item) => `
            <div class="chart-day">
              <div class="chart-bar-stack">
                <span class="bar bar-total" style="height:${Math.max(4, (item.total / maxValue) * 100)}%"></span>
                <span class="bar bar-confirmed" style="height:${Math.max(4, (item.confirmed / maxValue) * 100)}%"></span>
                <span class="bar bar-completed" style="height:${Math.max(4, (item.completed / maxValue) * 100)}%"></span>
                <span class="bar bar-cancelled" style="height:${Math.max(4, (item.cancelled / maxValue) * 100)}%"></span>
              </div>
              <small>${item.label}</small>
            </div>
          `
        )
        .join('')}
    </div>
  `;
};

const renderStatusBreakdown = (rows) => {
  const list = document.querySelector('[data-status-list]');
  if (!list) return;

  if (!rows.length) {
    list.innerHTML = emptyState('No status data yet.');
    return;
  }

  list.innerHTML = rows
    .map(
      (row) => `
        <div class="status-row">
          <span class="status-dot status-${row.status}"></span>
          <span>${row.status}</span>
          <strong>${row.percent}% (${row.count})</strong>
        </div>
      `
    )
    .join('');
};

const renderUpcoming = (rows) => {
  const list = document.querySelector('[data-upcoming-list]');
  if (!list) return;

  if (!rows.length) {
    list.innerHTML = emptyState('No upcoming appointments.');
    return;
  }

  list.innerHTML = rows
    .map(
      (appointment) => `
        <div class="stack-row">
          <span class="row-icon">T</span>
          <div>
            <strong>${formatTime(appointment.startTime)}</strong>
            <small>${formatDate(appointment.date)}</small>
          </div>
          <div class="stack-row-main">
            <strong>${appointment.patient}</strong>
            <small>with Dr. ${appointment.doctor}</small>
          </div>
          <span class="mini-pill status-${appointment.status}">${appointment.status}</span>
        </div>
      `
    )
    .join('');
};

const renderTopServices = (rows) => {
  const list = document.querySelector('[data-service-list]');
  if (!list) return;

  if (!rows.length) {
    list.innerHTML = emptyState('No service usage yet.');
    return;
  }

  list.innerHTML = rows
    .map(
      (service) => `
        <div class="service-row">
          <strong>${service.rank}</strong>
          <span>${service.name}</span>
          <div class="service-progress"><span style="width:${service.percent}%"></span></div>
          <b>${service.count} (${service.percent}%)</b>
        </div>
      `
    )
    .join('');
};

const timeAgo = (value) => {
  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.max(1, Math.round(diffMs / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} day(s) ago`;
};

const renderRegistrations = (rows) => {
  const list = document.querySelector('[data-registration-list]');
  if (!list) return;

  if (!rows.length) {
    list.innerHTML = emptyState('No recent registrations.');
    return;
  }

  list.innerHTML = rows
    .map(
      (user) => `
        <div class="stack-row">
          <span class="row-icon">${user.role === 'doctor' ? 'D' : 'P'}</span>
          <div class="stack-row-main">
            <strong>${user.name}</strong>
          </div>
          <span class="mini-pill">${user.role}</span>
          <small>${timeAgo(user.createdAt)}</small>
        </div>
      `
    )
    .join('');
};

const renderActivity = (rows) => {
  const list = document.querySelector('[data-activity-list]');
  if (!list) return;

  if (!rows.length) {
    list.innerHTML = emptyState('No recent activity.');
    return;
  }

  list.innerHTML = rows
    .map(
      (item) => `
        <div class="stack-row">
          <span class="row-icon">N</span>
          <div class="stack-row-main">
            <strong>${item.title}</strong>
            <small>${item.message}</small>
          </div>
          <small>${timeAgo(item.createdAt)}</small>
        </div>
      `
    )
    .join('');
};

const exportDashboardReport = async () => {
  const startInput = document.querySelector('[data-export-start]');
  const endInput = document.querySelector('[data-export-end]');
  const exportButton = document.querySelector('[data-export-report]');
  const startDate = startInput?.value;
  const endDate = endInput?.value;

  if (!startDate || !endDate) {
    alert('Please select a start date and end date before exporting.');
    return;
  }

  if (startDate > endDate) {
    alert('End date must be the same as or after the start date.');
    return;
  }

  try {
    if (exportButton) {
      exportButton.disabled = true;
      exportButton.textContent = 'Exporting...';
    }

    const query = new URLSearchParams({ startDate, endDate });
    const response = await fetch(`http://localhost:5000/api/reports/export?${query.toString()}`, {
      headers: {
        Authorization: `Bearer ${window.MedicalBookingApi.getToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Report export failed');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `clinic-report-${startDate}-to-${endDate}.xlsx`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    alert(error.message);
  } finally {
    if (exportButton) {
      exportButton.disabled = false;
      exportButton.textContent = 'Export Excel';
    }
  }
};

const loadAdminDashboard = async () => {
  try {
    dashboardData = await window.MedicalBookingApi.request('/reports/dashboard');
    const { summary } = dashboardData;

    setText('[data-total-appointments]', summary.totalAppointments || 0);
    setText('[data-pending-appointments]', summary.pendingAppointments || 0);
    setText('[data-confirmed-appointments]', summary.confirmedAppointments || 0);
    setText('[data-completed-appointments]', summary.completedAppointments || 0);
    setText('[data-cancelled-appointments]', summary.cancelledAppointments || 0);
    setText('[data-total-patients]', summary.totalPatients || 0);
    setText('[data-total-doctors]', summary.totalDoctors || 0);
    setText('[data-notification-count]', summary.unreadNotifications || 0);
    setText('[data-donut-total]', summary.totalAppointments || 0);
    setText('[data-chart-range]', `${dashboardData.range.start} - ${dashboardData.range.end}`);

    renderLineChart(dashboardData.weeklySeries || []);
    renderStatusBreakdown(dashboardData.statusBreakdown || []);
    renderUpcoming(dashboardData.upcomingAppointments || []);
    renderTopServices(dashboardData.topServices || []);
    renderRegistrations(dashboardData.recentRegistrations || []);
    renderActivity(dashboardData.activity || []);
  } catch (error) {
    console.error(error);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  setDefaultExportRange();
  loadAdminDashboard();
  const exportButton = document.querySelector('[data-export-report]');
  if (exportButton) exportButton.addEventListener('click', exportDashboardReport);
});
