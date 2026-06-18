const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentCode: { type: String, required: true, unique: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    schedule: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule' },
    appointmentDate: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: String,
    reason: String,
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'no_show'],
      default: 'pending',
    },
    statusHistory: [
      {
        status: {
          type: String,
          enum: ['pending', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'no_show'],
        },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        changedAt: { type: Date, default: Date.now },
        note: String,
      },
    ],
    rescheduledFrom: {
      appointmentDate: Date,
      startTime: String,
      endTime: String,
    },
  },
  { timestamps: true }
);

appointmentSchema.index(
  { doctor: 1, appointmentDate: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $nin: ['cancelled', 'rescheduled', 'no_show'] } },
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
