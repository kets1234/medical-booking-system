const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Notification = require('../models/Notification');
const Payment = require('../models/Payment');
const Service = require('../models/Service');
const User = require('../models/User');
const { asyncHandler } = require('../utils/crudController');
const XLSX = require('xlsx');

const getOverview = asyncHandler(async (req, res) => {
  const [patients, doctors, appointments, pendingAppointments, confirmedAppointments, completedAppointments, paidPayments] = await Promise.all([
    User.countDocuments({ role: 'patient' }),
    User.countDocuments({ role: 'doctor' }),
    Appointment.countDocuments(),
    Appointment.countDocuments({ status: 'pending' }),
    Appointment.countDocuments({ status: 'confirmed' }),
    Appointment.countDocuments({ status: 'completed' }),
    Payment.find({ status: 'paid' }).select('amount'),
  ]);

  const revenue = paidPayments.reduce((sum, payment) => sum + payment.amount, 0);

  res.json({
    patients,
    doctors,
    appointments,
    pendingAppointments,
    confirmedAppointments,
    completedAppointments,
    revenue,
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);

  const [
    totalAppointments,
    todayAppointments,
    completedAppointments,
    cancelledAppointments,
    noShowAppointments,
    doctorPerformance,
  ] = await Promise.all([
    Appointment.countDocuments(),
    Appointment.countDocuments({ appointmentDate: { $gte: todayStart, $lt: tomorrowStart } }),
    Appointment.countDocuments({ status: 'completed' }),
    Appointment.countDocuments({ status: 'cancelled' }),
    Appointment.countDocuments({ status: 'no_show' }),
    Appointment.aggregate([
      {
        $group: {
          _id: '$doctor',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
          noShow: { $sum: { $cond: [{ $eq: ['$status', 'no_show'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
  ]);

  const doctorIds = doctorPerformance.map((item) => item._id).filter(Boolean);
  const doctors = await Doctor.find({ _id: { $in: doctorIds } }).populate('user', 'name email');
  const doctorMap = new Map(doctors.map((doctor) => [String(doctor._id), doctor]));

  res.json({
    totalAppointments,
    todayAppointments,
    completedAppointments,
    cancelledAppointments,
    noShowAppointments,
    doctorPerformance: doctorPerformance.map((item) => {
      const doctor = doctorMap.get(String(item._id));
      const completionRate = item.total ? Math.round((item.completed / item.total) * 100) : 0;

      return {
        doctorId: item._id,
        name: doctor?.user?.name || 'Unknown doctor',
        specialization: doctor?.specialization || '',
        total: item.total,
        completed: item.completed,
        cancelled: item.cancelled,
        noShow: item.noShow,
        pending: item.pending,
        completionRate,
      };
    }),
  });
});

const startOfUtcDay = (date) => {
  const copy = new Date(date);
  copy.setUTCHours(0, 0, 0, 0);
  return copy;
};

const addDays = (date, days) => {
  const copy = new Date(date);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
};

const percent = (value, total) => (total ? Math.round((value / total) * 100) : 0);

const formatExcelDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

const statusLabel = (status) =>
  String(status || 'pending')
    .replace('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getExportDateRange = (query) => {
  const todayStart = startOfUtcDay(new Date());
  const defaultStart = addDays(todayStart, -6);
  const startDate = query.startDate ? new Date(`${query.startDate}T00:00:00.000Z`) : defaultStart;
  const endDate = query.endDate ? new Date(`${query.endDate}T00:00:00.000Z`) : todayStart;

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    const error = new Error('Please provide valid startDate and endDate values.');
    error.statusCode = 400;
    throw error;
  }

  const start = startOfUtcDay(startDate);
  const endExclusive = addDays(startOfUtcDay(endDate), 1);

  if (start >= endExclusive) {
    const error = new Error('End date must be the same as or after start date.');
    error.statusCode = 400;
    throw error;
  }

  return { start, endExclusive, startKey: formatExcelDate(start), endKey: formatExcelDate(addDays(endExclusive, -1)) };
};

const appendSheet = (workbook, rows, sheetName) => {
  const sheet = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Message: 'No data for the selected date range' }]);
  const columnWidths = Object.keys(rows[0] || { Message: '' }).map((key) => ({ wch: Math.max(14, key.length + 4) }));
  sheet['!cols'] = columnWidths;
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName);
};

const getDashboard = asyncHandler(async (req, res) => {
  const todayStart = startOfUtcDay(new Date());
  const tomorrowStart = addDays(todayStart, 1);
  const weekStart = addDays(todayStart, -6);

  const [
    totalAppointments,
    pendingAppointments,
    confirmedAppointments,
    completedAppointments,
    cancelledAppointments,
    totalPatients,
    totalDoctors,
    unreadNotifications,
    weeklyAppointments,
    statusCounts,
    upcomingAppointments,
    serviceUsage,
    recentRegistrations,
    recentNotifications,
  ] = await Promise.all([
    Appointment.countDocuments(),
    Appointment.countDocuments({ status: 'pending' }),
    Appointment.countDocuments({ status: 'confirmed' }),
    Appointment.countDocuments({ status: 'completed' }),
    Appointment.countDocuments({ status: 'cancelled' }),
    User.countDocuments({ role: 'patient' }),
    User.countDocuments({ role: 'doctor' }),
    Notification.countDocuments({ isRead: false }),
    Appointment.aggregate([
      { $match: { appointmentDate: { $gte: weekStart, $lt: tomorrowStart } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' } },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
    ]),
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Appointment.find({
      appointmentDate: { $gte: todayStart },
      status: { $in: ['pending', 'confirmed', 'rescheduled'] },
    })
      .populate('patient', 'name')
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
      .sort({ appointmentDate: 1, startTime: 1 })
      .limit(5),
    Appointment.aggregate([
      { $group: { _id: '$service', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    User.find({ role: { $in: ['patient', 'doctor'] } })
      .select('name role createdAt')
      .sort({ createdAt: -1 })
      .limit(5),
    Notification.find()
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const serviceIds = serviceUsage.map((item) => item._id).filter(Boolean);
  const services = await Service.find({ _id: { $in: serviceIds } }).select('name');
  const serviceMap = new Map(services.map((service) => [String(service._id), service.name]));
  const statusMap = new Map(statusCounts.map((item) => [item._id || 'pending', item.count]));
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index);
    const key = date.toISOString().slice(0, 10);
    const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    return { key, label };
  });

  const weeklySeries = weekDays.map((day) => {
    const counts = weeklyAppointments.filter((item) => item._id.day === day.key);
    const countFor = (status) => counts.find((item) => item._id.status === status)?.count || 0;
    return {
      label: day.label,
      total: counts.reduce((sum, item) => sum + item.count, 0),
      confirmed: countFor('confirmed'),
      completed: countFor('completed'),
      cancelled: countFor('cancelled'),
    };
  });

  const topServices = serviceUsage.map((item, index) => ({
    rank: index + 1,
    name: serviceMap.get(String(item._id)) || 'Unknown service',
    count: item.count,
    percent: percent(item.count, totalAppointments),
  }));

  const statusBreakdown = ['confirmed', 'pending', 'completed', 'cancelled'].map((status) => ({
    status,
    count: statusMap.get(status) || 0,
    percent: percent(statusMap.get(status) || 0, totalAppointments),
  }));

  res.json({
    range: {
      start: weekDays[0].label,
      end: weekDays[weekDays.length - 1].label,
    },
    summary: {
      totalAppointments,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      cancelledAppointments,
      totalPatients,
      totalDoctors,
      unreadNotifications,
    },
    weeklySeries,
    statusBreakdown,
    upcomingAppointments: upcomingAppointments.map((appointment) => ({
      id: appointment._id,
      code: appointment.appointmentCode,
      patient: appointment.patient?.name || 'Patient',
      doctor: appointment.doctor?.user?.name || 'Doctor',
      date: appointment.appointmentDate,
      startTime: appointment.startTime,
      status: appointment.status,
    })),
    topServices,
    recentRegistrations: recentRegistrations.map((user) => ({
      id: user._id,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt,
    })),
    activity: recentNotifications.map((notification) => ({
      id: notification._id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      user: notification.user?.name || '',
      createdAt: notification.createdAt,
    })),
  });
});

const exportReport = asyncHandler(async (req, res) => {
  const { start, endExclusive, startKey, endKey } = getExportDateRange(req.query);
  const match = { appointmentDate: { $gte: start, $lt: endExclusive } };

  const [appointments, totalPatients, totalDoctors] = await Promise.all([
    Appointment.find(match)
      .populate('patient', 'name email phone')
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate('service', 'name price durationMinutes')
      .sort({ appointmentDate: 1, startTime: 1 }),
    User.countDocuments({ role: 'patient' }),
    User.countDocuments({ role: 'doctor' }),
  ]);

  const counts = appointments.reduce(
    (totals, appointment) => {
      totals.total += 1;
      totals[appointment.status] = (totals[appointment.status] || 0) + 1;
      return totals;
    },
    { total: 0 }
  );

  const serviceTotals = new Map();
  const doctorTotals = new Map();

  appointments.forEach((appointment) => {
    const serviceName = appointment.service?.name || 'Unknown service';
    serviceTotals.set(serviceName, (serviceTotals.get(serviceName) || 0) + 1);

    const doctorId = String(appointment.doctor?._id || 'unknown');
    const existingDoctor = doctorTotals.get(doctorId) || {
      Doctor: appointment.doctor?.user?.name || 'Unknown doctor',
      Specialization: appointment.doctor?.specialization || '',
      Total: 0,
      Pending: 0,
      Confirmed: 0,
      Completed: 0,
      Cancelled: 0,
      Rescheduled: 0,
      'No Show': 0,
    };

    existingDoctor.Total += 1;
    const statusKey =
      appointment.status === 'no_show'
        ? 'No Show'
        : statusLabel(appointment.status);
    existingDoctor[statusKey] = (existingDoctor[statusKey] || 0) + 1;
    doctorTotals.set(doctorId, existingDoctor);
  });

  const summaryRows = [
    { Metric: 'Date range', Value: `${startKey} to ${endKey}` },
    { Metric: 'Total appointments', Value: counts.total || 0 },
    { Metric: 'Pending appointments', Value: counts.pending || 0 },
    { Metric: 'Confirmed appointments', Value: counts.confirmed || 0 },
    { Metric: 'Completed appointments', Value: counts.completed || 0 },
    { Metric: 'Cancelled appointments', Value: counts.cancelled || 0 },
    { Metric: 'Rescheduled appointments', Value: counts.rescheduled || 0 },
    { Metric: 'No-show appointments', Value: counts.no_show || 0 },
    { Metric: 'Total registered patients', Value: totalPatients },
    { Metric: 'Total registered doctors', Value: totalDoctors },
  ];

  const appointmentRows = appointments.map((appointment) => ({
    Code: appointment.appointmentCode,
    Date: formatExcelDate(appointment.appointmentDate),
    Time: appointment.startTime,
    Patient: appointment.patient?.name || '',
    'Patient Email': appointment.patient?.email || '',
    Doctor: appointment.doctor?.user?.name || '',
    Specialization: appointment.doctor?.specialization || '',
    Service: appointment.service?.name || '',
    Status: statusLabel(appointment.status),
    Reason: appointment.reason || '',
    Fee: appointment.service?.price || 0,
  }));

  const doctorRows = Array.from(doctorTotals.values()).map((doctor) => ({
    ...doctor,
    'Completion Rate': doctor.Total ? `${Math.round((doctor.Completed / doctor.Total) * 100)}%` : '0%',
  }));

  const serviceRows = Array.from(serviceTotals.entries())
    .map(([service, count]) => ({
      Service: service,
      Appointments: count,
      Share: `${percent(count, counts.total)}%`,
    }))
    .sort((first, second) => second.Appointments - first.Appointments);

  const workbook = XLSX.utils.book_new();
  appendSheet(workbook, summaryRows, 'Summary');
  appendSheet(workbook, appointmentRows, 'Appointments');
  appendSheet(workbook, doctorRows, 'Doctor Performance');
  appendSheet(workbook, serviceRows, 'Services');

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="clinic-report-${startKey}-to-${endKey}.xlsx"`);
  res.send(buffer);
});

module.exports = { exportReport, getAnalytics, getDashboard, getOverview };
