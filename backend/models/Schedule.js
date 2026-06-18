const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema(
  {
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    dayOfWeek: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      required: true,
    },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    slotMinutes: { type: Number, default: 30 },
    maxAppointmentsPerSlot: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

scheduleSchema.index({ doctor: 1, dayOfWeek: 1, startTime: 1, endTime: 1 });

module.exports = mongoose.model('Schedule', scheduleSchema);
