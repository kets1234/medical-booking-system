const User = require('../models/User');
const { asyncHandler } = require('../utils/crudController');

const listPatients = asyncHandler(async (req, res) => {
  const patients = await User.find({ role: 'patient' }).sort({ createdAt: -1 });
  res.json(patients);
});

const updatePatient = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'email', 'phone', 'dateOfBirth', 'gender', 'address', 'isActive'];
  const updates = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const patient = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'patient' },
    updates,
    { new: true, runValidators: true }
  );

  if (!patient) {
    return res.status(404).json({ message: 'Patient not found' });
  }

  res.json(patient);
});

const deactivatePatient = asyncHandler(async (req, res) => {
  const patient = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'patient' },
    { isActive: false },
    { new: true }
  );

  if (!patient) {
    return res.status(404).json({ message: 'Patient not found' });
  }

  res.json({ message: 'Patient deactivated', patient });
});

module.exports = { deactivatePatient, listPatients, updatePatient };
