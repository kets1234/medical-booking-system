const mongoose = require('mongoose');

const medicalRecordSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    diagnosis: String,
    notes: String,
    prescriptions: [
      {
        medication: String,
        dosage: String,
        instructions: String,
      },
    ],
    labRequests: [
      {
        testName: String,
        status: { type: String, enum: ['requested', 'completed'], default: 'requested' },
        resultFile: String,
      },
    ],
    attachments: [String],
  },
  { timestamps: true }
);

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);
