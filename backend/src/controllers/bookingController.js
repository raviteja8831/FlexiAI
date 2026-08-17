const { Op } = require('sequelize');
const Booking = require('../models/Booking');
const OwnerPlace = require('../models/OwnerPlace');
const PlaceImage = require('../models/PlaceImage');
const FlexieType = require('../models/FlexieType');
const City = require('../models/City');
const User = require('../models/User');
const bookingService = require('../services/booking.service');
const { notify } = require('../services/notification.service');

const BOOKING_INCLUDE = [
  {
    model: OwnerPlace, as: 'place',
    include: [
      { model: FlexieType, as: 'flexieType' },
      { model: PlaceImage, as: 'images', separate: true, order: [['display_order', 'ASC']], limit: 1 },
      { model: City, as: 'city' },
    ],
  },
  { model: User, as: 'customer', attributes: ['id', 'name', 'phone'] },
];

exports.create = async (req, res) => {
  const { place_id, start_date, end_date } = req.body;
  if (!place_id || !start_date || !end_date) {
    return res.status(400).json({ success: false, message: 'place_id, start_date and end_date are required' });
  }
  if (new Date(end_date) < new Date(start_date)) {
    return res.status(400).json({ success: false, message: 'End date must be on or after the start date' });
  }

  try {
    const place = await OwnerPlace.findOne({ where: { id: place_id, status: 'approved', is_active: true } });
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });
    if (place.owner_id === req.user.id) return res.status(400).json({ success: false, message: "You can't book your own listing" });

    const totalDays = bookingService.calcDays(start_date, end_date);
    if (totalDays < (place.min_booking_days || 1)) {
      return res.status(400).json({ success: false, message: `Minimum booking is ${place.min_booking_days} day(s)` });
    }

    const conflict = await bookingService.hasConflict(place_id, start_date, end_date);
    if (conflict) return res.status(409).json({ success: false, message: 'This place is not available for the selected dates' });

    const commissionPercent = await bookingService.getSetting('commission_percent', 10);
    const holdHours = await bookingService.getSetting('booking_hold_hours', 48);

    const subtotal = Number(place.price_per_day) * totalDays;
    const commissionAmount = Math.round(subtotal * commissionPercent) / 100;

    const booking = await Booking.create({
      place_id, customer_id: req.user.id, start_date, end_date, total_days: totalDays,
      price_per_day_snapshot: place.price_per_day,
      subtotal_amount: subtotal, commission_percent_snapshot: commissionPercent, commission_amount: commissionAmount,
      total_amount: subtotal,
      status: 'pending',
      hold_expires_at: new Date(Date.now() + holdHours * 60 * 60 * 1000),
    });

    const io = req.app.get('io');
    await notify(io, place.owner_id, 'booking_requested', {
      customer_name: req.user.name, place_title: place.title, start_date, end_date,
    }, { type: 'booking', id: booking.id });

    const full = await Booking.findByPk(booking.id, { include: BOOKING_INCLUDE });
    res.status(201).json({ success: true, booking: full });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to create booking' });
  }
};

exports.getMine = async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      where: { customer_id: req.user.id },
      include: BOOKING_INCLUDE,
      order: [['created_at', 'DESC']],
    });
    res.json({ success: true, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch bookings' });
  }
};

exports.getOne = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, { include: BOOKING_INCLUDE });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    const isParty = booking.customer_id === req.user.id || booking.place.owner_id === req.user.id;
    if (!isParty && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Access denied' });
    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch booking' });
  }
};

exports.cancel = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, { include: [{ model: OwnerPlace, as: 'place' }] });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    const isCustomer = booking.customer_id === req.user.id;
    const isOwner = booking.place.owner_id === req.user.id;
    if (!isCustomer && !isOwner) return res.status(403).json({ success: false, message: 'Access denied' });
    if (!['pending', 'approved', 'payment_pending'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: `Cannot cancel a ${booking.status} booking` });
    }

    await booking.update({ status: 'cancelled', cancelled_by: req.user.id, cancellation_reason: req.body.reason || null });

    const otherPartyId = isCustomer ? booking.place.owner_id : booking.customer_id;
    await notify(req.app.get('io'), otherPartyId, 'booking_cancelled', {
      place_title: booking.place.title, start_date: booking.start_date, end_date: booking.end_date,
      cancelled_by: isCustomer ? 'the customer' : 'the owner',
    }, { type: 'booking', id: booking.id });

    res.json({ success: true, message: 'Booking cancelled' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to cancel booking' });
  }
};

// ---- Owner ----

exports.getRequests = async (req, res) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    const bookings = await Booking.findAll({
      where,
      include: [
        { ...BOOKING_INCLUDE[0], where: { owner_id: req.user.id }, required: true },
        BOOKING_INCLUDE[1],
      ],
      order: [['created_at', 'DESC']],
    });
    res.json({ success: true, bookings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch booking requests' });
  }
};

exports.approve = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, { include: [{ model: OwnerPlace, as: 'place' }] });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.place.owner_id !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied' });
    if (booking.status !== 'pending') return res.status(400).json({ success: false, message: 'Only pending requests can be approved' });

    await booking.update({ status: 'approved', responded_at: new Date() });
    await notify(req.app.get('io'), booking.customer_id, 'booking_approved', {
      place_title: booking.place.title, start_date: booking.start_date, end_date: booking.end_date,
    }, { type: 'booking', id: booking.id });
    res.json({ success: true, message: 'Booking approved' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to approve booking' });
  }
};

exports.reject = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, { include: [{ model: OwnerPlace, as: 'place' }] });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.place.owner_id !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied' });
    if (booking.status !== 'pending') return res.status(400).json({ success: false, message: 'Only pending requests can be rejected' });

    const reason = req.body.reason || 'Not specified';
    await booking.update({ status: 'rejected', owner_response_reason: reason, responded_at: new Date() });
    await notify(req.app.get('io'), booking.customer_id, 'booking_rejected', {
      place_title: booking.place.title, reason,
    }, { type: 'booking', id: booking.id });
    res.json({ success: true, message: 'Booking rejected' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to reject booking' });
  }
};

// Occupied date ranges for a place — lets the customer's date picker gray out unavailable days.
exports.getPlaceCalendar = async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      where: {
        place_id: req.params.place_id,
        status: { [Op.in]: bookingService.ACTIVE_STATUSES },
        end_date: { [Op.gte]: new Date().toISOString().slice(0, 10) },
      },
      attributes: ['start_date', 'end_date'],
    });
    res.json({ success: true, occupied: bookings.map((b) => ({ start_date: b.start_date, end_date: b.end_date })) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch calendar' });
  }
};
