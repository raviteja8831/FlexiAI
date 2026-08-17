const OwnerPayout = require('../models/OwnerPayout');
const OwnerPlace = require('../models/OwnerPlace');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { notify } = require('../services/notification.service');

const PAYOUT_INCLUDE = [
  { model: Booking, as: 'booking', include: [{ model: OwnerPlace, as: 'place', attributes: ['id', 'title'] }] },
];

exports.getMine = async (req, res) => {
  try {
    const payouts = await OwnerPayout.findAll({ where: { owner_id: req.user.id }, include: PAYOUT_INCLUDE, order: [['created_at', 'DESC']] });
    const summary = {
      totalEarned: payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.net_payout_amount), 0),
      totalPending: payouts.filter((p) => p.status !== 'paid').reduce((s, p) => s + Number(p.net_payout_amount), 0),
    };
    res.json({ success: true, payouts, summary });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch payouts' });
  }
};

// ---- Admin ----

exports.adminGetAll = async (req, res) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    const payouts = await OwnerPayout.findAll({
      where, include: [...PAYOUT_INCLUDE, { model: User, as: 'owner', attributes: ['id', 'name', 'phone'] }],
      order: [['created_at', 'DESC']],
    });
    res.json({ success: true, payouts });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch payouts' });
  }
};

exports.markPaid = async (req, res) => {
  try {
    const payout = await OwnerPayout.findByPk(req.params.id, { include: PAYOUT_INCLUDE });
    if (!payout) return res.status(404).json({ success: false, message: 'Payout not found' });
    if (payout.status === 'paid') return res.status(400).json({ success: false, message: 'Already marked paid' });

    await payout.update({
      status: 'paid', paid_at: new Date(), marked_by: req.user.id,
      payout_reference: req.body.payout_reference || null,
    });

    await notify(req.app.get('io'), payout.owner_id, 'payout_paid', {
      amount: payout.net_payout_amount, place_title: payout.booking?.place?.title || 'your place',
    }, { type: 'payout', id: payout.id });

    res.json({ success: true, message: 'Payout marked as paid' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update payout' });
  }
};
