const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const OwnerPlace = require('../models/OwnerPlace');
const PlaceImage = require('../models/PlaceImage');
const FlexieType = require('../models/FlexieType');
const User = require('../models/User');
const Country = require('../models/Country');
const State = require('../models/State');
const City = require('../models/City');
const Area = require('../models/Area');
const Booking = require('../models/Booking');
const { notify } = require('../services/notification.service');

const DETAIL_INCLUDE = [
  { model: FlexieType, as: 'flexieType' },
  { model: PlaceImage, as: 'images', separate: true, order: [['display_order', 'ASC']] },
  { model: Country, as: 'country' },
  { model: State, as: 'state' },
  { model: City, as: 'city' },
  { model: Area, as: 'area' },
  { model: User, as: 'owner', attributes: ['id', 'name', 'phone'] },
];

// "Booked now" means a paid/active booking currently covers today's date — pending/approved
// (unpaid) requests still block new conflicting requests (see booking.service.hasConflict)
// but don't show the place as occupied here, since payment hasn't confirmed the slot yet.
async function getAvailability(placeId) {
  const today = new Date().toISOString().slice(0, 10);
  const current = await Booking.findOne({
    where: {
      place_id: placeId,
      status: { [Op.in]: ['paid', 'active'] },
      start_date: { [Op.lte]: today },
      end_date: { [Op.gte]: today },
    },
    order: [['end_date', 'DESC']],
  });
  if (current) return { status: 'booked', booked_until: current.end_date };
  return { status: 'available', booked_until: null };
}

async function withAvailability(place) {
  const json = place.toJSON ? place.toJSON() : place;
  json.availability = await getAvailability(json.id);
  return json;
}

exports.getMine = async (req, res) => {
  try {
    const places = await OwnerPlace.findAll({
      where: { owner_id: req.user.id, is_active: true },
      include: DETAIL_INCLUDE,
      order: [['created_at', 'DESC']],
    });
    const withAvail = await Promise.all(places.map(withAvailability));
    res.json({ success: true, places: withAvail });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch places' });
  }
};

exports.getOne = async (req, res) => {
  try {
    const where = { id: req.params.id };
    // Owners only ever see their own listings here; customers only ever see live,
    // approved listings (not another owner's draft/pending/rejected place). Admins see all.
    if (req.user.role === 'owner') where.owner_id = req.user.id;
    if (req.user.role === 'customer') { where.status = 'approved'; where.is_active = true; }
    const place = await OwnerPlace.findOne({ where, include: DETAIL_INCLUDE });
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });
    if (req.user.role === 'customer') place.increment('view_count').catch(() => {});
    res.json({ success: true, place: await withAvailability(place) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch place' });
  }
};

// Customer search/browse — only approved + active listings, with location/type/price filters.
exports.search = async (req, res) => {
  try {
    const { country_id, state_id, city_id, area_id, flexie_type_id, ownership_type, min_price, max_price, q } = req.query;

    const where = { status: 'approved', is_active: true };
    if (country_id) where.country_id = country_id;
    if (state_id) where.state_id = state_id;
    if (city_id) where.city_id = city_id;
    if (area_id) where.area_id = area_id;
    if (flexie_type_id) where.flexie_type_id = flexie_type_id;
    if (ownership_type) where.ownership_type = ownership_type;
    if (q) where.title = { [Op.like]: `%${q}%` };
    if (min_price || max_price) {
      where.price_per_day = {};
      if (min_price) where.price_per_day[Op.gte] = min_price;
      if (max_price) where.price_per_day[Op.lte] = max_price;
    }

    const places = await OwnerPlace.findAll({
      where, include: DETAIL_INCLUDE, order: [['created_at', 'DESC']], limit: 100,
    });
    const withAvail = await Promise.all(places.map(withAvailability));
    res.json({ success: true, places: withAvail });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to search places' });
  }
};

exports.create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const {
      flexie_type_id, title, description, specs, address_line,
      country_id, state_id, city_id, area_id, pincode, latitude, longitude, ownership_type,
      price_per_day, price_per_week, price_per_month, min_booking_days,
    } = req.body;

    const place = await OwnerPlace.create({
      owner_id: req.user.id, flexie_type_id, title, description, specs: specs || {},
      address_line, country_id, state_id, city_id, area_id, pincode, latitude, longitude,
      ownership_type: ownership_type === 'government' ? 'government' : 'private',
      price_per_day, price_per_week, price_per_month, min_booking_days: min_booking_days || 1,
      status: 'draft',
    });
    const full = await OwnerPlace.findByPk(place.id, { include: DETAIL_INCLUDE });
    res.status(201).json({ success: true, place: await withAvailability(full) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to create place' });
  }
};

exports.update = async (req, res) => {
  try {
    const place = await OwnerPlace.findOne({ where: { id: req.params.id, owner_id: req.user.id } });
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });

    const {
      flexie_type_id, title, description, specs, address_line,
      country_id, state_id, city_id, area_id, pincode, latitude, longitude, ownership_type,
      price_per_day, price_per_week, price_per_month, min_booking_days,
    } = req.body;

    // Editing an already-approved listing sends it back for re-approval —
    // keeps the admin in the loop on material changes (price/specs/location).
    const nextStatus = place.status === 'approved' ? 'pending_approval' : place.status;

    await place.update({
      flexie_type_id, title, description, specs, address_line,
      country_id, state_id, city_id, area_id, pincode, latitude, longitude,
      ownership_type: ownership_type === 'government' ? 'government' : 'private',
      price_per_day, price_per_week, price_per_month, min_booking_days,
      status: nextStatus,
    });
    const full = await OwnerPlace.findByPk(place.id, { include: DETAIL_INCLUDE });
    res.json({ success: true, place: await withAvailability(full) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to update place' });
  }
};

exports.submit = async (req, res) => {
  try {
    const place = await OwnerPlace.findOne({ where: { id: req.params.id, owner_id: req.user.id } });
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });
    if (!['draft', 'rejected'].includes(place.status)) {
      return res.status(400).json({ success: false, message: 'Only draft or rejected listings can be submitted' });
    }

    const missing = [];
    if (!place.title) missing.push('title');
    if (!place.flexie_type_id) missing.push('flexie type');
    if (!place.city_id) missing.push('city');
    if (!place.latitude || !place.longitude) missing.push('map location');
    if (!place.price_per_day) missing.push('price per day');
    const imageCount = await PlaceImage.count({ where: { place_id: place.id } });
    if (imageCount === 0) missing.push('at least one photo');
    if (missing.length) {
      return res.status(400).json({ success: false, message: `Missing required fields: ${missing.join(', ')}` });
    }

    await place.update({ status: 'pending_approval', rejection_reason: null });

    const io = req.app.get('io');
    const admins = await User.findAll({ where: { role: 'admin', is_active: true }, attributes: ['id'] });
    await Promise.all(admins.map((a) => notify(io, a.id, 'new_listing_pending', {
      place_title: place.title, owner_name: req.user.name,
    }, { type: 'listing', id: place.id })));

    res.json({ success: true, message: 'Submitted for admin approval' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to submit place' });
  }
};

exports.remove = async (req, res) => {
  try {
    const place = await OwnerPlace.findOne({ where: { id: req.params.id, owner_id: req.user.id } });
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });
    await place.update({ is_active: false });
    res.json({ success: true, message: 'Place removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to remove place' });
  }
};

// ---- Admin ----

exports.adminGetAll = async (req, res) => {
  try {
    const where = { is_active: true };
    if (req.query.status) where.status = req.query.status;
    const places = await OwnerPlace.findAll({ where, include: DETAIL_INCLUDE, order: [['created_at', 'DESC']] });
    const withAvail = await Promise.all(places.map(withAvailability));
    res.json({ success: true, places: withAvail });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch places' });
  }
};

exports.adminGetPending = async (req, res) => {
  try {
    const places = await OwnerPlace.findAll({
      where: { status: 'pending_approval', is_active: true },
      include: DETAIL_INCLUDE,
      order: [['created_at', 'ASC']],
    });
    res.json({ success: true, places });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch pending places' });
  }
};

exports.adminApprove = async (req, res) => {
  try {
    const place = await OwnerPlace.findByPk(req.params.id);
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });
    await place.update({ status: 'approved', approved_by: req.user.id, approved_at: new Date(), rejection_reason: null });
    await notify(req.app.get('io'), place.owner_id, 'listing_approved', { place_title: place.title }, { type: 'listing', id: place.id });
    res.json({ success: true, message: 'Place approved' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to approve place' });
  }
};

exports.adminReject = async (req, res) => {
  const { reason } = req.body;
  try {
    const place = await OwnerPlace.findByPk(req.params.id);
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });
    const rejectionReason = reason || 'Not specified';
    await place.update({ status: 'rejected', rejection_reason: rejectionReason, approved_by: null, approved_at: null });
    await notify(req.app.get('io'), place.owner_id, 'listing_rejected', { place_title: place.title, reason: rejectionReason }, { type: 'listing', id: place.id });
    res.json({ success: true, message: 'Place rejected' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to reject place' });
  }
};
