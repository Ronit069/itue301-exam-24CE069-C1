const mongoose = require('mongoose');
const { ALLOWED_SLOTS, ALLOWED_VISIT_TYPES } = require('../models/Appointment');
const { parseUtcMidnight, getTodayUtcMidnight } = require('../utils/dateUtils');

function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing doctorId',
    });
  }

  const normalizedDate = parseUtcMidnight(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment date',
    });
  }

  if (normalizedDate < getTodayUtcMidnight()) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}`,
    });
  }

  const effectiveVisitType = visitType === undefined ? 'in-person' : visitType;
  if (!ALLOWED_VISIT_TYPES.includes(effectiveVisitType)) {
    return res.status(400).json({
      success: false,
      message: `visitType must be one of: ${ALLOWED_VISIT_TYPES.join(', ')}`,
    });
  }

  req.normalizedDate = normalizedDate;
  req.effectiveVisitType = effectiveVisitType;
  return next();
}

module.exports = validateAppointment;
