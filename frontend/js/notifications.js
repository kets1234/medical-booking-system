const notificationList = document.querySelector('[data-notification-list]');
const reminderButton = document.querySelector('[data-run-reminders]');
const dashboardLink = document.querySelector('[data-dashboard-link]');

let notifications = [];

const dashboardByRole = {
  patient: 'patient-dashboard.html',
  doctor: 'doctor-dashboard.html',
  admin: 'admin-dashboard.html',
};

const showNotificationMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const loadNotifications = async () => {
  try {
    notifications = await window.MedicalBookingApi.request('/notifications');

    if (!notifications.length) {
      notificationList.innerHTML = '<tr><td colspan="6">No notifications yet.</td></tr>';
      return;
    }

    notificationList.innerHTML = notifications
      .map(
        (notification) => `
          <tr>
            <td>${(notification.type || 'general').replaceAll('_', ' ')}</td>
            <td>${notification.title || ''}</td>
            <td>${notification.message || ''}</td>
            <td>${notification.channels?.join(', ') || 'app'}</td>
            <td>${notification.isRead ? 'Read' : 'Unread'}</td>
            <td>
              ${
                notification.isRead
                  ? ''
                  : `<button class="button button-secondary button-small" type="button" data-read="${notification._id}">Mark read</button>`
              }
            </td>
          </tr>
        `
      )
      .join('');
  } catch (error) {
    notificationList.innerHTML = `<tr><td colspan="6">${error.message}</td></tr>`;
  }
};

if (notificationList) {
  notificationList.addEventListener('click', async (event) => {
    const notificationId = event.target.dataset.read;
    if (!notificationId) return;

    try {
      await window.MedicalBookingApi.request(`/notifications/${notificationId}/read`, {
        method: 'PATCH',
      });
      await loadNotifications();
    } catch (error) {
      showNotificationMessage(error.message);
    }
  });
}

if (reminderButton) {
  reminderButton.addEventListener('click', async () => {
    try {
      const result = await window.MedicalBookingApi.request('/notifications/reminders/run', {
        method: 'POST',
      });
      showNotificationMessage(`${result.count} reminder notification(s) processed.`, 'success');
      await loadNotifications();
    } catch (error) {
      showNotificationMessage(error.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', loadNotifications);

document.addEventListener('DOMContentLoaded', () => {
  const user = window.MedicalBookingAuth?.getCurrentUser?.();
  if (dashboardLink && user?.role) {
    dashboardLink.href = dashboardByRole[user.role] || 'index.html';
  }
});
