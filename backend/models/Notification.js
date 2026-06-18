const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['appointment_created', 'appointment_confirmed', 'appointment_cancelled', 'appointment_reminder', 'appointment_rescheduled', 'general'],
      default: 'general',
    },
    channels: [{ type: String, enum: ['app', 'email', 'push'] }],
    isRead: { type: Boolean, default: false },
    sentAt: Date,
    emailSentAt: Date,
    pushSentAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
