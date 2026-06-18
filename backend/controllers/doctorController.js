const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { asyncHandler } = require('../utils/crudController');

const doctorPopulate = 'user services';

const list = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find().populate(doctorPopulate).sort({ createdAt: -1 });
  res.json(doctors);
});

const create = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    specialization,
    licenseNumber,
    bio,
    profilePhoto,
    clinicRoom,
    experienceYears,
    consultationFee,
    services,
    isAvailable,
  } = req.body;

  if (!name || !email || !password || !specialization || !licenseNumber) {
    return res.status(400).json({
      message: 'Name, email, password, specialization, and license number are required',
    });
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: 'doctor',
    isActive: true,
  });

  try {
    const doctor = await Doctor.create({
      user: user._id,
      specialization,
      licenseNumber,
      bio,
      profilePhoto,
      clinicRoom,
      experienceYears,
      consultationFee,
      services,
      isAvailable,
    });

    const populatedDoctor = await Doctor.findById(doctor._id).populate(doctorPopulate);
    res.status(201).json(populatedDoctor);
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }
});

const getById = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate(doctorPopulate);

  if (!doctor) {
    return res.status(404).json({ message: 'Doctor not found' });
  }

  res.json(doctor);
});

const update = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);

  if (!doctor) {
    return res.status(404).json({ message: 'Doctor not found' });
  }

  const userUpdates = {};
  ['name', 'email', 'phone', 'isActive'].forEach((field) => {
    if (req.body[field] !== undefined) userUpdates[field] = req.body[field];
  });

  if (Object.keys(userUpdates).length > 0) {
    await User.findByIdAndUpdate(doctor.user, userUpdates, { runValidators: true });
  }

  if (req.body.password) {
    const user = await User.findById(doctor.user).select('+password');
    user.password = req.body.password;
    await user.save();
  }

  [
    'specialization',
    'licenseNumber',
    'bio',
    'profilePhoto',
    'clinicRoom',
    'experienceYears',
    'consultationFee',
    'services',
    'isAvailable',
  ].forEach((field) => {
    if (req.body[field] !== undefined) doctor[field] = req.body[field];
  });

  await doctor.save();
  const populatedDoctor = await Doctor.findById(doctor._id).populate(doctorPopulate);
  res.json(populatedDoctor);
});

const remove = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findByIdAndDelete(req.params.id);

  if (!doctor) {
    return res.status(404).json({ message: 'Doctor not found' });
  }

  await User.findByIdAndUpdate(doctor.user, { isActive: false });
  res.json({ message: 'Doctor deleted' });
});

module.exports = { list, create, getById, update, remove };
