const { Op } = require('sequelize');
const User = require('../models/User');
const PlatformSetting = require('../models/PlatformSetting');
const OwnerPlace = require('../models/OwnerPlace');
const Booking = require('../models/Booking');

exports.getSettings = async (req, res) => {
  try {
    const rows = await PlatformSetting.findAll();
    const settings = Object.fromEntries(rows.map((r) => [r.key_name, r.value]));
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch settings' });
  }
};

exports.updateSetting = async (req, res) => {
  const { key_name, value } = req.body;
  if (!key_name) return res.status(400).json({ success: false, message: 'key_name required' });
  try {
    const [setting] = await PlatformSetting.upsert({ key_name, value: String(value), updated_by: req.user.id });
    res.json({ success: true, setting });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update setting' });
  }
};

exports.getUsers = async (req, res) => {
  const { role } = req.query;
  try {
    const where = role ? { role } : {};
    const users = await User.findAll({
      where,
      attributes: { exclude: ['password_hash', 'otp_code'] },
      order: [['created_at', 'DESC']],
    });
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
};

exports.setUserActive = async (req, res) => {
  const { is_active } = req.body;
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await user.update({ is_active: !!is_active });
    res.json({ success: true, message: is_active ? 'User activated' : 'User deactivated' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update user' });
  }
};

exports.setUserRole = async (req, res) => {
  const { role } = req.body;
  if (!['customer', 'owner', 'admin', 'designer'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await user.update({ role });
    res.json({ success: true, message: 'Role updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update role' });
  }
};

// Designers are provisioned by admin only — no self-signup, mirrors how the admin
// account itself is created (backend/scripts/createAdmin.js), but reachable from the app.
exports.createDesigner = async (req, res) => {
  const { name, phone, password } = req.body;
  if (!name || !phone || !password) return res.status(400).json({ success: false, message: 'name, phone and password are required' });
  try {
    const existing = await User.findOne({ where: { phone } });
    if (existing) return res.status(409).json({ success: false, message: 'A user with this phone number already exists' });

    const user = await User.create({ name, phone, password_hash: password, role: 'designer', is_active: true, is_verified: true });
    res.status(201).json({ success: true, user: { id: user.id, name: user.name, phone: user.phone, role: user.role } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create designer account' });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const [totalUsers, totalCustomers, totalOwners, pendingApprovals, totalPlaces, totalBookings, revenueRow] = await Promise.all([
      User.count(),
      User.count({ where: { role: 'customer' } }),
      User.count({ where: { role: 'owner' } }),
      OwnerPlace.count({ where: { status: 'pending_approval', is_active: true } }),
      OwnerPlace.count({ where: { is_active: true } }),
      Booking.count(),
      Booking.sum('commission_amount', { where: { status: { [Op.in]: ['paid', 'active', 'completed'] } } }),
    ]);
    res.json({
      success: true,
      dashboard: {
        totalUsers, totalCustomers, totalOwners,
        pendingApprovals, totalPlaces,
        totalBookings,
        totalRevenue: Number(revenueRow || 0),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard' });
  }
};
