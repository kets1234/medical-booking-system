const Appointment = require('../models/Appointment');
const Schedule = require('../models/Schedule');
const { asyncHandler } = require('../utils/crudController');
const { dayOfWeekFromDate, generateSlots, rangesOverlap, timeToMinutes } = require('../utils/timeSlots');

const populate = {
  path: 'doctor',
  populate: { path: 'user', select: 'name email phone' },
};

const ensureValidTimeRange = (startTime, endTime) => {
  if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    const error = new Error('Start time must be earlier than end time');
    error.statusCode = 400;
    throw error;
  }
};

const ensureNoScheduleOverlap = async ({ doctor, dayOfWeek, startTime, endTime, excludeId }) => {
  const schedules = await Schedule.find({
    doctor,
    dayOfWeek,
    isActive: true,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });

  const hasOverlap = schedules.some((schedule) =>
    rangesOverlap(startTime, endTime, schedule.startTime, schedule.endTime)
  );

  if (hasOverlap) {
    const error = new Error('This schedule overlaps an existing active schedule for the doctor');
    error.statusCode = 409;
    throw error;
  }
};

const list = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.doctor) filter.doctor = req.query.doctor;
  if (req.query.dayOfWeek) filter.dayOfWeek = req.query.dayOfWeek;
  if (req.query.active === 'true') filter.isActive = true;

  const schedules = await Schedule.find(filter).populate(populate).sort({ dayOfWeek: 1, startTime: 1 });
  res.json(schedules);
});

const create = asyncHandler(async (req, res) => {
  ensureValidTimeRange(req.body.startTime, req.body.endTime);
  await ensureNoScheduleOverlap(req.body);

  const schedule = await Schedule.create(req.body);
  const populatedSchedule = await Schedule.findById(schedule._id).populate(populate);
  res.status(201).json(populatedSchedule);
});

const getById = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id).populate(populate);

  if (!schedule) {
    return res.status(404).json({ message: 'Schedule not found' });
  }

  res.json(schedule);
});

const update = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);

  if (!schedule) {
    return res.status(404).json({ message: 'Schedule not found' });
  }

  const nextSchedule = {
    doctor: req.body.doctor || schedule.doctor,
    dayOfWeek: req.body.dayOfWeek || schedule.dayOfWeek,
    startTime: req.body.startTime || schedule.startTime,
    endTime: req.body.endTime || schedule.endTime,
  };

  ensureValidTimeRange(nextSchedule.startTime, nextSchedule.endTime);
  await ensureNoScheduleOverlap({ ...nextSchedule, excludeId: schedule._id });

  [
    'doctor',
    'dayOfWeek',
    'startTime',
    'endTime',
    'slotMinutes',
    'maxAppointmentsPerSlot',
    'isActive',
  ].forEach((field) => {
    if (req.body[field] !== undefined) schedule[field] = req.body[field];
  });

  await schedule.save();
  const populatedSchedule = await Schedule.findById(schedule._id).populate(populate);
  res.json(populatedSchedule);
});

const remove = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findByIdAndDelete(req.params.id);

  if (!schedule) {
    return res.status(404).json({ message: 'Schedule not found' });
  }

  res.json({ message: 'Schedule deleted' });
});

const available = asyncHandler(async (req, res) => {
  const { doctor, date } = req.query;

  if (!doctor || !date) {
    return res.status(400).json({ message: 'Doctor and date are required' });
  }

  const dayOfWeek = dayOfWeekFromDate(date);
  const schedules = await Schedule.find({ doctor, dayOfWeek, isActive: true }).populate(populate);
  const appointmentDate = new Date(date);
  appointmentDate.setUTCHours(0, 0, 0, 0);

  const appointments = await Appointment.find({
    doctor,
    appointmentDate,
    status: { $nin: ['cancelled', 'no_show'] },
  }).select('startTime');

  const bookedTimes = new Set(appointments.map((appointment) => appointment.startTime));
  const slots = schedules.flatMap((schedule) =>
    generateSlots(schedule.startTime, schedule.endTime, schedule.slotMinutes).map((slot) => ({
      schedule: schedule._id,
      doctor: schedule.doctor,
      dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      isBooked: bookedTimes.has(slot.startTime),
    }))
  );

  res.json({ doctor, date, dayOfWeek, slots: slots.filter((slot) => !slot.isBooked) });
});

module.exports = { list, create, getById, update, remove, available };
