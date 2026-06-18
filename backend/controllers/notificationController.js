const Notification = require('../models/Notification');
const User = require('../models/User');
const { asyncHandler } = require('../utils/crudController');
const { sendAppointmentReminders } = require('../utils/notificationService');

const list = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.user.role !== 'admin') {
    filter.user = req.user._id;
  }

  const notifications = await Notification.find(filter)
    .populate('user appointment')
    .sort({ createdAt: -1 });

  res.json(notifications);
});

const markRead = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };

  if (req.user.role !== 'admin') {
    filter.user = req.user._id;
  }

  const notification = await Notification.findOneAndUpdate(filter, { isRead: true }, { new: true });

  if (!notification) {
    return res.status(404).json({ message: 'Notification not found' });
  }

  res.json(notification);
});

const registerPushToken = asyncHandler(async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ message: 'Push token is required' });
  }

  await User.findByIdAndUpdate(req.user._id, { $addToSet: { pushTokens: token } });
  res.json({ message: 'Push token registered' });
});

const runReminders = asyncHandler(async (req, res) => {
  const notifications = await sendAppointmentReminders();
  res.json({ message: 'Appointment reminders processed', count: notifications.length });
});

module.exports = { list, markRead, registerPushToken, runReminders };
