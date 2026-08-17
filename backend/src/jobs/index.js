const cron = require('node-cron');
const { Op } = require('sequelize');
const Booking = require('../models/Booking');
const OwnerPlace = require('../models/OwnerPlace');
const Payment = require('../models/Payment');
const PlatformSetting = require('../models/PlatformSetting');
const phonepe = require('../services/phonepe.service');
const { notify } = require('../services/notification.service');
const { createPayoutForBooking } = require('../services/payout.service');

async function getSetting(key, fallback) {
  const row = await PlatformSetting.findByPk(key);
  const val = row ? Number(row.value) : NaN;
  return Number.isFinite(val) ? val : fallback;
}

// Every 15 min: pending requests the owner never responded to within the hold
// window auto-expire, freeing the dates for other customers to request.
function expireStalePendingBookings(io) {
  cron.schedule('*/15 * * * *', async () => {
    try {
      const stale = await Booking.findAll({
        where: { status: 'pending', hold_expires_at: { [Op.lt]: new Date() } },
        include: [{ model: OwnerPlace, as: 'place' }],
      });
      for (const booking of stale) {
        await booking.update({ status: 'expired' });
        await notify(io, booking.customer_id, 'booking_expired', { place_title: booking.place?.title || 'the place' }, { type: 'booking', id: booking.id });
      }
      if (stale.length) console.log(`[cron] expired ${stale.length} stale pending booking(s)`);
    } catch (err) {
      console.error('[cron] expireStalePendingBookings failed:', err.message);
    }
  });
}

// Daily: paid/active bookings ending within the reminder window get a one-time notice.
function bookingExpiringSoonReminder(io) {
  cron.schedule('0 9 * * *', async () => {
    try {
      const days = await getSetting('booking_expiring_soon_days', 2);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() + days);
      const soon = await Booking.findAll({
        where: {
          status: { [Op.in]: ['paid', 'active'] },
          reminder_sent: false,
          end_date: { [Op.lte]: cutoff.toISOString().slice(0, 10), [Op.gte]: new Date().toISOString().slice(0, 10) },
        },
        include: [{ model: OwnerPlace, as: 'place' }],
      });
      for (const booking of soon) {
        await notify(io, booking.customer_id, 'booking_expiring_soon', { place_title: booking.place?.title || 'the place', end_date: booking.end_date }, { type: 'booking', id: booking.id });
        await booking.update({ reminder_sent: true });
      }
      if (soon.length) console.log(`[cron] sent ${soon.length} expiring-soon reminder(s)`);
    } catch (err) {
      console.error('[cron] bookingExpiringSoonReminder failed:', err.message);
    }
  });
}

// Hourly: paid -> active once start_date arrives; active -> completed once end_date passes.
// Completion is when the owner payout ledger row gets created.
function bookingLifecycleTransition(io) {
  cron.schedule('0 * * * *', async () => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const [toActivateCount] = await Booking.update(
        { status: 'active' },
        { where: { status: 'paid', start_date: { [Op.lte]: today } } },
      );
      if (toActivateCount) console.log(`[cron] activated ${toActivateCount} booking(s)`);

      const toComplete = await Booking.findAll({
        where: { status: 'active', end_date: { [Op.lt]: today } },
        include: [{ model: OwnerPlace, as: 'place' }],
      });
      for (const booking of toComplete) {
        await booking.update({ status: 'completed' });
        if (booking.place) {
          await createPayoutForBooking(booking, booking.place).catch((err) => console.error('[payout] create failed:', err.message));
        }
        await notify(io, booking.customer_id, 'booking_completed', { place_title: booking.place?.title || 'the place' }, { type: 'booking', id: booking.id });
      }
      if (toComplete.length) console.log(`[cron] completed ${toComplete.length} booking(s), payouts queued`);
    } catch (err) {
      console.error('[cron] bookingLifecycleTransition failed:', err.message);
    }
  });
}

// Every 10 min: payments stuck initiated/pending past the timeout get a fresh status
// check against PhonePe — covers a lost webhook. Marked failed if still unresolved.
function paymentReconciliationSweep() {
  cron.schedule('*/10 * * * *', async () => {
    try {
      const timeoutMin = await getSetting('payment_reconciliation_timeout_minutes', 30);
      const cutoff = new Date(Date.now() - timeoutMin * 60 * 1000);
      const stuck = await Payment.findAll({
        where: { status: { [Op.in]: ['initiated', 'pending'] }, created_at: { [Op.lt]: cutoff } },
      });
      for (const payment of stuck) {
        try {
          const result = await phonepe.checkStatus(payment.merchant_transaction_id);
          if (result.success) await payment.update({ status: 'success', completed_at: new Date(), raw_response: result.response });
          else await payment.update({ status: 'failed', completed_at: new Date(), raw_response: result.response });
        } catch {
          // Gateway still unreachable (e.g. placeholder credentials) — leave for the next sweep.
        }
      }
      if (stuck.length) console.log(`[cron] reconciled ${stuck.length} stuck payment(s)`);
    } catch (err) {
      console.error('[cron] paymentReconciliationSweep failed:', err.message);
    }
  });
}

// Daily digest nudging admins about the pending-approval queue (on top of the
// immediate per-submission notification already sent in placeController.submit).
function listingApprovalDigest(io) {
  cron.schedule('0 9 * * *', async () => {
    try {
      const User = require('../models/User');
      const pendingCount = await OwnerPlace.count({ where: { status: 'pending_approval', is_active: true } });
      if (!pendingCount) return;
      const admins = await User.findAll({ where: { role: 'admin', is_active: true }, attributes: ['id'] });
      for (const admin of admins) io?.to(`user_${admin.id}`).emit('admin:pending_digest', { pendingCount });
    } catch (err) {
      console.error('[cron] listingApprovalDigest failed:', err.message);
    }
  });
}

function registerJobs(io) {
  expireStalePendingBookings(io);
  bookingExpiringSoonReminder(io);
  bookingLifecycleTransition(io);
  paymentReconciliationSweep();
  listingApprovalDigest(io);
}

module.exports = { registerJobs };
