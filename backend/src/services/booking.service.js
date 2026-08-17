const { Op } = require('sequelize');
const Booking = require('../models/Booking');
const PlaceBlockedDate = require('../models/PlaceBlockedDate');
const PlatformSetting = require('../models/PlatformSetting');

// Bookings in any of these statuses occupy the calendar and block conflicting requests.
// (approved-but-unpaid still holds the slot — Phase 6 either moves it to paid or it
// eventually hold-expires via the cron job, freeing the dates again.)
const ACTIVE_STATUSES = ['pending', 'approved', 'payment_pending', 'paid', 'active'];

async function getSetting(key, fallback) {
  const row = await PlatformSetting.findByPk(key);
  const val = row ? Number(row.value) : NaN;
  return Number.isFinite(val) ? val : fallback;
}

async function hasConflict(placeId, startDate, endDate, excludeBookingId) {
  const where = {
    place_id: placeId,
    status: { [Op.in]: ACTIVE_STATUSES },
    start_date: { [Op.lte]: endDate },
    end_date: { [Op.gte]: startDate },
  };
  if (excludeBookingId) where.id = { [Op.ne]: excludeBookingId };

  const overlappingBooking = await Booking.count({ where });
  if (overlappingBooking > 0) return true;

  const overlappingBlock = await PlaceBlockedDate.count({
    where: { place_id: placeId, start_date: { [Op.lte]: endDate }, end_date: { [Op.gte]: startDate } },
  });
  return overlappingBlock > 0;
}

// Inclusive day count — a booking from the 1st to the 3rd is 3 days.
function calcDays(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return Math.round((end - start) / 86400000) + 1;
}

module.exports = { ACTIVE_STATUSES, getSetting, hasConflict, calcDays };
