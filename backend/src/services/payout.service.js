const OwnerPayout = require('../models/OwnerPayout');

// Called once a booking completes — the owner has now actually delivered the service
// (the space was occupied for the full period), so the payout ledger entry is created
// here rather than at payment time. Admin marks it paid out-of-band (bank transfer, etc).
async function createPayoutForBooking(booking, place, invoiceId) {
  const gross = Number(booking.subtotal_amount);
  const commission = Number(booking.commission_amount || 0);
  const net = gross - commission;

  return OwnerPayout.create({
    owner_id: place.owner_id, booking_id: booking.id, invoice_id: invoiceId || null,
    gross_amount: gross, commission_deducted: commission, net_payout_amount: net,
    status: 'pending',
  });
}

module.exports = { createPayoutForBooking };
