const timeToMinutes = (time) => {
  const [hours, minutes] = String(time).split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

const rangesOverlap = (startA, endA, startB, endB) =>
  timeToMinutes(startA) < timeToMinutes(endB) && timeToMinutes(startB) < timeToMinutes(endA);

const generateSlots = (startTime, endTime, slotMinutes) => {
  const slots = [];
  let cursor = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  while (cursor + slotMinutes <= end) {
    slots.push({
      startTime: minutesToTime(cursor),
      endTime: minutesToTime(cursor + slotMinutes),
    });
    cursor += slotMinutes;
  }

  return slots;
};

const dayOfWeekFromDate = (date) =>
  new Date(date).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }).toLowerCase();

module.exports = {
  dayOfWeekFromDate,
  generateSlots,
  rangesOverlap,
  timeToMinutes,
};
