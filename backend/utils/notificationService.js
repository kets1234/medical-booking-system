const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');
const User = require('../models/User');
const sendEmail = require('./sendEmail');

const formatAppointmentDate = (appointment) => {
  const date = appointment.appointmentDate
    ? new Date(appointment.appointmentDate).toLocaleDateString()
    : 'your appointment date';
  return `${date} at ${appointment.startTime || 'the scheduled time'}`;
};

const deliverEmail = async ({ user, title, message }) => {
  if (!user?.email || !process.env.EMAIL_HOST) return null;

  try {
    return await sendEmail({
      to: user.email,
      subject: title,
      text: message,
      html: `<p>${message}</p>`,
    });
  } catch (error) {
    console.error(`Email notification failed for ${user.email}: ${error.message}`);
    return null;
  }
};

const deliverPush = async ({ user, title, message }) => {
  if (!user?.pushTokens?.length) return null;

  console.log(`Push notification queued for ${user.email}: ${title} - ${message}`);
  return true;
};

const createNotification = async ({ user, appointment, title, message, type, channels = ['app', 'email', 'push'] }) => {
  const targetUser = typeof user === 'object' && user.email ? user : await User.findById(user);

  if (!targetUser) return null;

  const notification = await Notification.create({
    user: targetUser._id,
    appointment: appointment?._id || appointment,
    title,
    message,
    type,
    channels,
    sentAt: new Date(),
  });

  if (channels.includes('email')) {
    const emailResult = await deliverEmail({ user: targetUser, title, message });
    if (emailResult) notification.emailSentAt = new Date();
  }

  if (channels.includes('push')) {
    const pushResult = await deliverPush({ user: targetUser, title, message });
    if (pushResult) notification.pushSentAt = new Date();
  }

  if (notification.isModified()) await notification.save();
  return notification;
};

const notifyAppointmentCreated = async (appointment) => {
  const populated = await Appointment.findById(appointment._id).populate('patient doctor service');
  const patient = await User.findById(populated.patient?._id || populated.patient);
  const message = `Your appointment ${populated.appointmentCode} is pending for ${formatAppointmentDate(populated)}.`;

  return createNotification({
    user: patient,
    appointment: populated,
    title: 'New appointment request',
    message,
    type: 'appointment_created',
  });
};

const notifyAppointmentStatus = async (appointment, status) => {
  const populated = await Appointment.findById(appointment._id).populate('patient doctor service');
  const patient = await User.findById(populated.patient?._id || populated.patient);
  const statusTitles = {
    confirmed: 'Appointment confirmed',
    cancelled: 'Appointment cancelled',
    rescheduled: 'Appointment rescheduled',
    completed: 'Appointment completed',
    no_show: 'Appointment marked no-show',
  };
  const typeMap = {
    confirmed: 'appointment_confirmed',
    cancelled: 'appointment_cancelled',
    rescheduled: 'appointment_rescheduled',
  };
  const message = `Your appointment ${populated.appointmentCode} is now ${status.replace('_', ' ')} for ${formatAppointmentDate(populated)}.`;

  return createNotification({
    user: patient,
    appointment: populated,
    title: statusTitles[status] || 'Appointment update',
    message,
    type: typeMap[status] || 'general',
  });
};

const sendAppointmentReminders = async () => {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);
  const dayAfter = new Date(tomorrow);
  dayAfter.setDate(dayAfter.getDate() + 1);

  const appointments = await Appointment.find({
    appointmentDate: { $gte: tomorrow, $lt: dayAfter },
    status: { $in: ['pending', 'confirmed', 'rescheduled'] },
  }).populate('patient service');

  const notifications = [];

  for (const appointment of appointments) {
    const patient = await User.findById(appointment.patient?._id || appointment.patient);
    notifications.push(
      await createNotification({
        user: patient,
        appointment,
        title: 'Appointment reminder',
        message: `Reminder: appointment ${appointment.appointmentCode} is scheduled for ${formatAppointmentDate(appointment)}.`,
        type: 'appointment_reminder',
      })
    );
  }

  return notifications.filter(Boolean);
};

module.exports = {
  createNotification,
  notifyAppointmentCreated,
  notifyAppointmentStatus,
  sendAppointmentReminders,
};
