const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Schedule = require('../models/Schedule');
const { asyncHandler, createCrudController } = require('../utils/crudController');
const generateAppointmentCode = require('../utils/generateAppointmentCode');
const { notifyAppointmentCreated, notifyAppointmentStatus } = require('../utils/notificationService');
const { dayOfWeekFromDate, generateSlots } = require('../utils/timeSlots');

const appointmentPopulate = [
  'patient',
  'service',
  'schedule',
  { path: 'doctor', populate: { path: 'user', select: 'name email phone' } },
];

const baseController = createCrudController(Appointment, {
  populate: appointmentPopulate,
});

const statusTransitions = {
  pending: ['confirmed', 'cancelled', 'rescheduled', 'no_show'],
  confirmed: ['completed', 'cancelled', 'rescheduled', 'no_show'],
  completed: [],
  cancelled: [],
  rescheduled: ['confirmed', 'cancelled', 'no_show'],
  no_show: [],
};

const allowedStatusRoles = {
  confirmed: ['admin', 'doctor'],
  completed: ['admin', 'doctor'],
  cancelled: ['admin', 'doctor', 'patient'],
  rescheduled: ['admin', 'doctor', 'patient'],
  no_show: ['admin', 'doctor'],
};

const normalizeDate = (value) => {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

const ensureBookableSlot = async ({ doctor, schedule: scheduleId, appointmentDate, startTime, excludeAppointmentId }) => {
  const normalizedDate = normalizeDate(appointmentDate);
  const schedule = await Schedule.findOne({
    _id: scheduleId,
    doctor,
    dayOfWeek: dayOfWeekFromDate(normalizedDate),
    isActive: true,
  });

  if (!schedule) {
    const error = new Error('No active schedule matches this doctor and date');
    error.statusCode = 400;
    throw error;
  }

  const validSlot = generateSlots(schedule.startTime, schedule.endTime, schedule.slotMinutes).find(
    (slot) => slot.startTime === startTime
  );

  if (!validSlot) {
    const error = new Error('Selected time is not available in this schedule');
    error.statusCode = 400;
    throw error;
  }

  const existingAppointment = await Appointment.findOne({
    doctor,
    appointmentDate: normalizedDate,
    startTime,
    status: { $nin: ['cancelled', 'rescheduled', 'no_show'] },
    ...(excludeAppointmentId ? { _id: { $ne: excludeAppointmentId } } : {}),
  });

  if (existingAppointment) {
    const error = new Error('This time slot is already booked');
    error.statusCode = 409;
    throw error;
  }

  return { appointmentDate: normalizedDate, endTime: validSlot.endTime };
};

const list = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.user?.role === 'patient') {
    filter.patient = req.user._id;
  }

  if (req.user?.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id }).select('_id');
    if (!doctor) return res.json([]);
    filter.doctor = doctor?._id;
  }

  const appointments = await Appointment.find(filter)
    .populate(appointmentPopulate)
    .sort({ appointmentDate: -1, startTime: -1 });

  res.json(appointments);
});

const create = asyncHandler(async (req, res) => {
  const patient = req.user?.role === 'patient' ? req.user._id : req.body.patient;

  if (!patient) {
    return res.status(400).json({ message: 'Patient is required' });
  }

  const slot = await ensureBookableSlot({
    doctor: req.body.doctor,
    schedule: req.body.schedule,
    appointmentDate: req.body.appointmentDate,
    startTime: req.body.startTime,
  });

  const appointment = await Appointment.create({
    ...req.body,
    patient,
    appointmentDate: slot.appointmentDate,
    endTime: slot.endTime,
    appointmentCode: req.body.appointmentCode || generateAppointmentCode(),
    status: 'pending',
    statusHistory: [{ status: 'pending', changedBy: req.user?._id, note: 'Appointment booked' }],
  });

  const populatedAppointment = await Appointment.findById(appointment._id).populate(appointmentPopulate);
  await notifyAppointmentCreated(appointment);
  res.status(201).json(populatedAppointment);
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status, note, appointmentDate, startTime, schedule } = req.body;

  if (!status) {
    return res.status(400).json({ message: 'Status is required' });
  }

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({ message: 'Appointment not found' });
  }

  const allowedNextStatuses = statusTransitions[appointment.status] || [];

  if (!allowedNextStatuses.includes(status)) {
    return res.status(400).json({
      message: `Cannot change appointment from ${appointment.status} to ${status}`,
    });
  }

  if (!(allowedStatusRoles[status] || []).includes(req.user.role)) {
    return res.status(403).json({ message: 'You cannot apply this appointment status' });
  }

  if (status === 'rescheduled') {
    if (!appointmentDate || !startTime || !schedule) {
      return res.status(400).json({
        message: 'Schedule, appointment date, and start time are required to reschedule',
      });
    }

    const nextSlot = await ensureBookableSlot({
      doctor: appointment.doctor,
      schedule,
      appointmentDate,
      startTime,
      excludeAppointmentId: appointment._id,
    });

    appointment.rescheduledFrom = {
      appointmentDate: appointment.appointmentDate,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
    };
    appointment.schedule = schedule;
    appointment.appointmentDate = nextSlot.appointmentDate;
    appointment.startTime = startTime;
    appointment.endTime = nextSlot.endTime;
  }

  appointment.status = status;
  appointment.statusHistory.push({
    status,
    changedBy: req.user._id,
    note,
  });

  await appointment.save();
  await notifyAppointmentStatus(appointment, status);
  const populatedAppointment = await Appointment.findById(appointment._id).populate(appointmentPopulate);
  res.json(populatedAppointment);
});

module.exports = { ...baseController, list, create, updateStatus };
