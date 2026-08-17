const { Op, fn, col, literal } = require('sequelize');
const sequelize = require('../config/database');
const Booking = require('../models/Booking');
const OwnerPlace = require('../models/OwnerPlace');
const User = require('../models/User');
const OwnerPayout = require('../models/OwnerPayout');

// Single combined endpoint — the admin Reports screen renders all of this in one view,
// so one round-trip is simpler than stitching together several separate chart requests.
exports.getOverview = async (req, res) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);

    const revenueRows = await Booking.findAll({
      attributes: [
        [fn('DATE_FORMAT', col('created_at'), '%Y-%m'), 'month'],
        [fn('SUM', col('commission_amount')), 'commission'],
        [fn('SUM', col('total_amount')), 'gross'],
        [fn('COUNT', col('id')), 'count'],
      ],
      where: { status: { [Op.in]: ['paid', 'active', 'completed'] }, created_at: { [Op.gte]: sixMonthsAgo } },
      group: [literal("DATE_FORMAT(created_at, '%Y-%m')")],
      order: [[literal("DATE_FORMAT(created_at, '%Y-%m')"), 'ASC']],
      raw: true,
    });

    const bookingsByStatusRows = await Booking.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    const topPlacesRows = await Booking.findAll({
      attributes: [
        'place_id',
        [fn('COUNT', col('Booking.id')), 'bookingCount'],
        [fn('SUM', col('Booking.total_amount')), 'revenue'],
      ],
      where: { status: { [Op.in]: ['paid', 'active', 'completed'] } },
      include: [{ model: OwnerPlace, as: 'place', attributes: ['title'] }],
      group: ['place_id', 'place.id'],
      order: [[literal('revenue'), 'DESC']],
      limit: 5,
      raw: true,
      nest: true,
    });

    const topOwnersRows = await OwnerPayout.findAll({
      attributes: ['owner_id', [fn('SUM', col('OwnerPayout.net_payout_amount')), 'totalEarnings'], [fn('COUNT', col('OwnerPayout.id')), 'payoutCount']],
      include: [{ model: User, as: 'owner', attributes: ['name'] }],
      group: ['owner_id', 'owner.id'],
      order: [[literal('totalEarnings'), 'DESC']],
      limit: 5,
      raw: true,
      nest: true,
    });

    const [totalPlaces, approvedPlaces, occupiedNow] = await Promise.all([
      OwnerPlace.count({ where: { is_active: true } }),
      OwnerPlace.count({ where: { is_active: true, status: 'approved' } }),
      Booking.count({
        where: { status: { [Op.in]: ['paid', 'active'] }, start_date: { [Op.lte]: new Date().toISOString().slice(0, 10) }, end_date: { [Op.gte]: new Date().toISOString().slice(0, 10) } },
      }),
    ]);

    res.json({
      success: true,
      report: {
        revenueByMonth: revenueRows.map((r) => ({ month: r.month, commission: Number(r.commission || 0), gross: Number(r.gross || 0), count: Number(r.count || 0) })),
        bookingsByStatus: bookingsByStatusRows.map((r) => ({ status: r.status, count: Number(r.count) })),
        topPlaces: topPlacesRows.map((r) => ({ id: r.place_id, title: r.place?.title || 'Unknown', bookingCount: Number(r.bookingCount), revenue: Number(r.revenue) })),
        topOwners: topOwnersRows.map((r) => ({ id: r.owner_id, name: r.owner?.name || 'Unknown', totalEarnings: Number(r.totalEarnings), payoutCount: Number(r.payoutCount) })),
        occupancy: { totalPlaces, approvedPlaces, occupiedNow, occupancyRate: approvedPlaces ? Math.round((occupiedNow / approvedPlaces) * 100) : 0 },
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to build report' });
  }
};
