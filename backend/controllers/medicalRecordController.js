const MedicalRecord = require('../models/MedicalRecord');
const { asyncHandler, createCrudController } = require('../utils/crudController');

const baseController = createCrudController(MedicalRecord, {
  populate: 'patient doctor appointment',
});

const list = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.user?.role === 'patient') {
    filter.patient = req.user._id;
  }

  if ((req.user?.role === 'doctor' || req.user?.role === 'admin') && req.query.patient) {
    filter.patient = req.query.patient;
  }

  const records = await MedicalRecord.find(filter)
    .populate('patient doctor appointment')
    .sort({ createdAt: -1 });

  res.json(records);
});

const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Document file is required' });
  }

  const patient = req.user.role === 'patient' ? req.user._id : req.body.patient;

  if (!patient) {
    return res.status(400).json({ message: 'Patient is required' });
  }

  const record = await MedicalRecord.create({
    patient,
    appointment: req.body.appointment || undefined,
    notes: req.body.notes || 'Patient uploaded document',
    attachments: [`/uploads/${req.file.filename}`],
  });

  const populatedRecord = await MedicalRecord.findById(record._id).populate('patient doctor appointment');
  res.status(201).json(populatedRecord);
});

const create = asyncHandler(async (req, res) => {
  const Doctor = require('../models/Doctor');
  const doctor = req.user.role === 'doctor' ? await Doctor.findOne({ user: req.user._id }) : null;
  const prescriptions = Array.isArray(req.body.prescriptions)
    ? req.body.prescriptions
    : req.body.prescription
      ? [{ medication: req.body.prescription, dosage: req.body.dosage, instructions: req.body.instructions }]
      : [];
  const labRequests = req.body.labRequest
    ? [{ testName: req.body.labRequest, status: 'requested' }]
    : req.body.labRequests || [];

  if (!req.body.patient) {
    return res.status(400).json({ message: 'Patient is required' });
  }

  const record = await MedicalRecord.create({
    patient: req.body.patient,
    doctor: doctor?._id || req.body.doctor,
    appointment: req.body.appointment || undefined,
    diagnosis: req.body.diagnosis,
    notes: req.body.notes,
    prescriptions,
    labRequests,
  });

  const populatedRecord = await MedicalRecord.findById(record._id).populate('patient doctor appointment');
  res.status(201).json(populatedRecord);
});

const remove = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };

  if (req.user.role === 'patient') {
    filter.patient = req.user._id;
  }

  const record = await MedicalRecord.findOneAndDelete(filter);

  if (!record) {
    return res.status(404).json({ message: 'Medical document not found' });
  }

  res.json({ message: 'Medical document deleted' });
});

module.exports = { ...baseController, create, list, uploadDocument, remove };
