const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { Op } = require('sequelize');
const DesignRequest = require('../models/DesignRequest');
const DesignAsset = require('../models/DesignAsset');
const Booking = require('../models/Booking');
const OwnerPlace = require('../models/OwnerPlace');
const PlaceImage = require('../models/PlaceImage');
const FlexieType = require('../models/FlexieType');
const User = require('../models/User');
const { notify } = require('../services/notification.service');

const uploadDir = path.join(__dirname, '../../uploads');
const thumbDir = path.join(uploadDir, 'thumbs');
if (!fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `design_${req.params.id}_${Date.now()}${ext}`);
  },
});
exports.upload = multer({ storage, fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith('image/')), limits: { fileSize: 10 * 1024 * 1024 } });

const FULL_INCLUDE = [
  { model: Booking, as: 'booking' },
  {
    model: OwnerPlace, as: 'place', attributes: ['id', 'title', 'owner_id', 'specs', 'flexie_type_id'],
    include: [{ model: FlexieType, as: 'flexieType', attributes: ['id', 'name', 'spec_template'] }],
  },
  { model: User, as: 'admin', attributes: ['id', 'name'] },
  { model: User, as: 'designer', attributes: ['id', 'name', 'phone'] },
  { model: DesignAsset, as: 'assets', separate: true, order: [['created_at', 'DESC']] },
];

function canAccess(req, dr) {
  if (req.user.role === 'admin') return true;
  if (req.user.role === 'designer') return dr.designer_id === req.user.id;
  if (req.user.role === 'owner') return dr.place.owner_id === req.user.id;
  if (req.user.role === 'customer') return dr.booking.customer_id === req.user.id;
  return false;
}

// Bookings past the approval stage that don't have a design request yet —
// the admin picks from this list to start a new brief.
exports.getEligibleBookings = async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      where: { status: { [Op.in]: ['approved', 'payment_pending', 'paid', 'active'] } },
      include: [
        { model: OwnerPlace, as: 'place', attributes: ['id', 'title'] },
        { model: User, as: 'customer', attributes: ['id', 'name', 'phone'] },
        { model: DesignRequest, as: 'designRequest', required: false },
      ],
      order: [['created_at', 'DESC']],
    });
    res.json({ success: true, bookings: bookings.filter((b) => !b.designRequest) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch eligible bookings' });
  }
};

exports.create = async (req, res) => {
  const { booking_id, designer_id, brief_content, brief_colors, main_content, sub_content } = req.body;
  try {
    const booking = await Booking.findByPk(booking_id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!['approved', 'payment_pending', 'paid', 'active'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: 'Booking must be approved before a design can be assigned' });
    }
    const designer = designer_id ? await User.findOne({ where: { id: designer_id, role: 'designer' } }) : null;
    if (designer_id && !designer) return res.status(400).json({ success: false, message: 'Designer not found' });

    const dr = await DesignRequest.create({
      booking_id, place_id: booking.place_id, admin_id: req.user.id, designer_id: designer_id || null,
      brief_content, brief_colors: brief_colors || [], main_content, sub_content, status: 'assigned',
    });

    if (designer) {
      const place = await OwnerPlace.findByPk(booking.place_id);
      await notify(req.app.get('io'), designer.id, 'design_assigned', { place_title: place.title }, { type: 'design', id: dr.id });
    }

    const full = await DesignRequest.findByPk(dr.id, { include: FULL_INCLUDE });
    res.status(201).json({ success: true, designRequest: full });
  } catch (err) {
    console.error(err);
    if (err.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ success: false, message: 'This booking already has a design request' });
    res.status(500).json({ success: false, message: 'Failed to create design request' });
  }
};

exports.adminGetAll = async (req, res) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    const requests = await DesignRequest.findAll({ where, include: FULL_INCLUDE, order: [['created_at', 'DESC']] });
    res.json({ success: true, designRequests: requests });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch design requests' });
  }
};

exports.getMine = async (req, res) => {
  try {
    const requests = await DesignRequest.findAll({ where: { designer_id: req.user.id }, include: FULL_INCLUDE, order: [['created_at', 'DESC']] });
    res.json({ success: true, designRequests: requests });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch design requests' });
  }
};

// Customer only sees a design request once there's actually something for them to look at.
exports.getForCustomer = async (req, res) => {
  try {
    const requests = await DesignRequest.findAll({
      where: { status: { [Op.in]: ['sample_selected', 'customer_approved', 'customer_rejected', 'deployed'] } },
      include: [...FULL_INCLUDE.map((inc) => (inc.as === 'booking' ? { ...inc, where: { customer_id: req.user.id }, required: true } : inc))],
      order: [['created_at', 'DESC']],
    });
    res.json({ success: true, designRequests: requests });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch design requests' });
  }
};

exports.getOne = async (req, res) => {
  try {
    const dr = await DesignRequest.findByPk(req.params.id, { include: FULL_INCLUDE });
    if (!dr) return res.status(404).json({ success: false, message: 'Design request not found' });
    if (!canAccess(req, dr)) return res.status(403).json({ success: false, message: 'Access denied' });
    res.json({ success: true, designRequest: dr });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch design request' });
  }
};

exports.uploadAsset = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No image uploaded' });
  try {
    const dr = await DesignRequest.findByPk(req.params.id, { include: FULL_INCLUDE });
    if (!dr) return res.status(404).json({ success: false, message: 'Design request not found' });

    const role = req.user.role === 'designer' ? 'sample' : 'brief_photo';
    if (role === 'sample' && dr.designer_id !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied' });
    if (role === 'brief_photo' && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Access denied' });

    const thumbFilename = `thumb_${path.basename(req.file.filename, path.extname(req.file.filename))}.jpg`;
    await sharp(req.file.path).resize(400, 300, { fit: 'cover' }).jpeg({ quality: 80 }).toFile(path.join(thumbDir, thumbFilename));

    const requestedSlot = req.body.slot;
    const slot = role === 'brief_photo' && ['main_photo', 'sub_photo', 'logo'].includes(requestedSlot) ? requestedSlot : null;
    // A slot is one-per-request (e.g. only one "logo") — uploading a new one for an
    // already-filled slot replaces it rather than leaving stale duplicates behind.
    if (slot) await DesignAsset.destroy({ where: { design_request_id: dr.id, role: 'brief_photo', slot } });

    const asset = await DesignAsset.create({
      design_request_id: dr.id, uploaded_by: req.user.id, role, slot,
      image_url: `/uploads/${req.file.filename}`, thumbnail_url: `/uploads/thumbs/${thumbFilename}`,
      notes: req.body.notes || null,
    });

    if (role === 'sample' && ['assigned', 'customer_rejected'].includes(dr.status)) {
      await dr.update({ status: 'samples_submitted' });
      await notify(req.app.get('io'), dr.admin_id, 'design_samples_submitted', {
        place_title: dr.place.title, designer_name: req.user.name,
      }, { type: 'design', id: dr.id });
    }

    res.status(201).json({ success: true, asset });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to upload asset' });
  }
};

exports.selectSample = async (req, res) => {
  const { asset_id } = req.body;
  try {
    const dr = await DesignRequest.findByPk(req.params.id, { include: FULL_INCLUDE });
    if (!dr) return res.status(404).json({ success: false, message: 'Design request not found' });
    if (!['samples_submitted', 'sample_selected', 'customer_rejected'].includes(dr.status)) {
      return res.status(400).json({ success: false, message: `Cannot select a sample while status is ${dr.status}` });
    }

    await DesignAsset.update({ is_selected: false }, { where: { design_request_id: dr.id, role: 'sample' } });
    const [updated] = await DesignAsset.update({ is_selected: true }, { where: { id: asset_id, design_request_id: dr.id, role: 'sample' } });
    if (!updated) return res.status(404).json({ success: false, message: 'Sample not found' });

    await dr.update({ status: 'sample_selected' });
    await notify(req.app.get('io'), dr.booking.customer_id, 'design_sample_selected', { place_title: dr.place.title }, { type: 'design', id: dr.id });
    res.json({ success: true, message: 'Sample selected and sent to customer' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to select sample' });
  }
};

exports.customerApprove = async (req, res) => {
  try {
    const dr = await DesignRequest.findByPk(req.params.id, { include: FULL_INCLUDE });
    if (!dr) return res.status(404).json({ success: false, message: 'Design request not found' });
    if (dr.booking.customer_id !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied' });
    if (dr.status !== 'sample_selected') return res.status(400).json({ success: false, message: 'No design pending your review' });

    await dr.update({ status: 'customer_approved' });
    const io = req.app.get('io');
    await notify(io, dr.admin_id, 'design_customer_approved', { place_title: dr.place.title }, { type: 'design', id: dr.id });
    if (dr.designer_id) await notify(io, dr.designer_id, 'design_customer_approved', { place_title: dr.place.title }, { type: 'design', id: dr.id });
    await notify(io, dr.place.owner_id, 'design_customer_approved', { place_title: dr.place.title }, { type: 'design', id: dr.id });
    res.json({ success: true, message: 'Design approved' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to approve design' });
  }
};

exports.customerReject = async (req, res) => {
  try {
    const dr = await DesignRequest.findByPk(req.params.id, { include: FULL_INCLUDE });
    if (!dr) return res.status(404).json({ success: false, message: 'Design request not found' });
    if (dr.booking.customer_id !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied' });
    if (dr.status !== 'sample_selected') return res.status(400).json({ success: false, message: 'No design pending your review' });

    const feedback = req.body.feedback || 'No specific feedback given';
    await dr.update({ status: 'customer_rejected', customer_feedback: feedback });
    if (dr.designer_id) {
      await notify(req.app.get('io'), dr.designer_id, 'design_customer_rejected', { place_title: dr.place.title, feedback }, { type: 'design', id: dr.id });
    }
    res.json({ success: true, message: 'Feedback sent to the designer' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to submit feedback' });
  }
};

exports.deploy = async (req, res) => {
  try {
    const dr = await DesignRequest.findByPk(req.params.id, { include: FULL_INCLUDE });
    if (!dr) return res.status(404).json({ success: false, message: 'Design request not found' });
    if (dr.status !== 'customer_approved') return res.status(400).json({ success: false, message: 'Design must be customer-approved before deploying' });

    await dr.update({ status: 'deployed', deployed_at: new Date() });

    // The now-live design becomes part of the place's own photo gallery — customers
    // browsing later see what's actually on the board, not just the owner's original photos.
    const selectedSample = (dr.assets || []).find((a) => a.role === 'sample' && a.is_selected);
    if (selectedSample) {
      const existingCount = await PlaceImage.count({ where: { place_id: dr.place_id } });
      await PlaceImage.create({
        place_id: dr.place_id, image_url: selectedSample.image_url, thumbnail_url: selectedSample.thumbnail_url,
        is_primary: false, display_order: existingCount,
      });
    }

    const io = req.app.get('io');
    const recipients = [dr.booking.customer_id, dr.place.owner_id, dr.designer_id].filter(Boolean);
    await Promise.all(recipients.map((id) => notify(io, id, 'design_deployed', { place_title: dr.place.title }, { type: 'design', id: dr.id })));
    res.json({ success: true, message: 'Marked as deployed' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to mark deployed' });
  }
};
