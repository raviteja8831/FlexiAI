const crypto = require('crypto');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const OwnerPlace = require('../models/OwnerPlace');
const phonepe = require('../services/phonepe.service');
const { notify } = require('../services/notification.service');
const { createInvoiceForBooking } = require('../services/invoice.service');

function generateMerchantTxnId(bookingId) {
  return `FLX${bookingId}${Date.now()}${crypto.randomBytes(2).toString('hex')}`.toUpperCase();
}

// Customer starts checkout for an approved booking.
exports.initiate = async (req, res) => {
  const { booking_id } = req.body;
  try {
    const booking = await Booking.findOne({ where: { id: booking_id, customer_id: req.user.id } });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!['approved', 'payment_pending'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: `Cannot pay for a ${booking.status} booking` });
    }

    const merchantTransactionId = generateMerchantTxnId(booking.id);
    const payment = await Payment.create({
      booking_id: booking.id, merchant_transaction_id: merchantTransactionId,
      amount: booking.total_amount, status: 'initiated',
    });

    try {
      const redirectUrl = `${process.env.PHONEPE_REDIRECT_URL}?merchantTransactionId=${merchantTransactionId}`;
      const order = await phonepe.createOrder({
        merchantTransactionId, amountRupees: Number(booking.total_amount), userId: req.user.id,
        redirectUrl, callbackUrl: process.env.PHONEPE_CALLBACK_URL,
      });

      await payment.update({ raw_request: order.request, raw_response: order.response, status: 'pending' });
      await booking.update({ status: 'payment_pending' });

      res.json({ success: true, redirectUrl: order.redirectUrl, merchantTransactionId });
    } catch (gatewayErr) {
      // Placeholder sandbox credentials will land here until real ones are configured —
      // keep the audit trail (payment row marked failed) instead of silently losing it.
      console.error('PhonePe createOrder failed:', gatewayErr.response?.data || gatewayErr.message);
      await payment.update({ status: 'failed', raw_response: gatewayErr.response?.data || { error: gatewayErr.message } });
      res.status(502).json({ success: false, message: 'Payment gateway unavailable — PhonePe sandbox credentials may not be configured yet.' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to initiate payment' });
  }
};

// PhonePe redirects the customer's browser/webview here after checkout completes/cancels.
// Public route — status is re-verified server-side via checkStatus, never trusted from query params.
exports.redirect = async (req, res) => {
  const { merchantTransactionId } = req.query;
  try {
    const payment = await Payment.findOne({ where: { merchant_transaction_id: merchantTransactionId } });
    if (!payment) return res.redirect('flexieai://payment-result?status=error');

    const booking = await Booking.findByPk(payment.booking_id);
    try {
      const result = await phonepe.checkStatus(merchantTransactionId);
      await applyPaymentResult(req.app.get('io'), payment, booking, result);
    } catch (gatewayErr) {
      console.error('PhonePe checkStatus failed:', gatewayErr.response?.data || gatewayErr.message);
    }

    res.redirect(`flexieai://payment-result?status=${payment.status}&bookingId=${payment.booking_id}`);
  } catch (err) {
    console.error(err);
    res.redirect('flexieai://payment-result?status=error');
  }
};

// PhonePe's async server-to-server webhook — signature-verified, not JWT-authenticated.
exports.callback = async (req, res) => {
  try {
    const base64Payload = req.body?.response;
    const xVerify = req.headers['x-verify'];
    if (!base64Payload || !phonepe.verifyCallbackSignature(base64Payload, xVerify)) {
      return res.status(400).json({ success: false, message: 'Invalid signature' });
    }

    const decoded = JSON.parse(Buffer.from(base64Payload, 'base64').toString('utf8'));
    const merchantTransactionId = decoded?.data?.merchantTransactionId;
    const payment = await Payment.findOne({ where: { merchant_transaction_id: merchantTransactionId } });
    if (!payment) return res.status(200).json({ success: true }); // ack anyway — nothing to reconcile

    const booking = await Booking.findByPk(payment.booking_id);
    await applyPaymentResult(req.app.get('io'), payment, booking, {
      response: decoded, success: decoded?.code === 'PAYMENT_SUCCESS',
      phonepeTransactionId: decoded?.data?.transactionId, paymentInstrument: decoded?.data?.paymentInstrument?.type,
    }, base64Payload);

    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(200).json({ success: true }); // webhook: ack even on our own error, don't trigger PhonePe retries storms
  }
};

// Idempotent — a payment already in a terminal state is left alone (redirect + webhook can both fire).
async function applyPaymentResult(io, payment, booking, result, rawCallbackPayload) {
  if (['success', 'failed'].includes(payment.status)) return;

  const update = {
    status: result.success ? 'success' : 'failed',
    phonepe_transaction_id: result.phonepeTransactionId || payment.phonepe_transaction_id,
    payment_instrument: result.paymentInstrument || payment.payment_instrument,
    raw_response: result.response,
    completed_at: new Date(),
  };
  if (rawCallbackPayload) update.raw_callback_payload = rawCallbackPayload;
  await payment.update(update);

  if (!booking) return;
  const place = await OwnerPlace.findByPk(booking.place_id);
  const placeTitle = place?.title || 'your place';

  if (result.success) {
    await booking.update({ status: 'paid' });
    if (place) await createInvoiceForBooking(booking, place, payment.id).catch((err) => console.error('[invoice] create failed:', err.message));
    await notify(io, booking.customer_id, 'payment_success', { amount: payment.amount, place_title: placeTitle }, { type: 'payment', id: payment.id });
    if (place) await notify(io, place.owner_id, 'payment_success', { amount: payment.amount, place_title: placeTitle }, { type: 'payment', id: payment.id });
  } else {
    // Booking reverts to 'approved' so the customer can retry payment instead of being stuck.
    await booking.update({ status: 'approved' });
    await notify(io, booking.customer_id, 'payment_failed', { amount: payment.amount, place_title: placeTitle }, { type: 'payment', id: payment.id });
  }
}

// Mobile polls this while waiting for the customer to finish checkout.
exports.getStatus = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.bookingId, { include: [{ model: OwnerPlace, as: 'place' }] });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    const isParty = booking.customer_id === req.user.id || booking.place.owner_id === req.user.id;
    if (!isParty && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Access denied' });

    const payment = await Payment.findOne({ where: { booking_id: booking.id }, order: [['created_at', 'DESC']] });
    if (!payment) return res.json({ success: true, payment: null, bookingStatus: booking.status });

    if (['initiated', 'pending'].includes(payment.status)) {
      try {
        const result = await phonepe.checkStatus(payment.merchant_transaction_id);
        await applyPaymentResult(req, payment, booking, result);
        await payment.reload();
        await booking.reload();
      } catch {
        // Gateway unreachable (e.g. placeholder credentials) — fall back to last-known DB state.
      }
    }

    res.json({ success: true, payment, bookingStatus: booking.status });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch payment status' });
  }
};
