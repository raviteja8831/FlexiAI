// PhonePe Payment Gateway integration — PG v1 salt-key/X-VERIFY checksum flow.
// Sandbox/preprod host by default (PHONEPE_HOST). Needs real PHONEPE_MERCHANT_ID/
// PHONEPE_SALT_KEY from the PhonePe Business Dashboard before any call here will
// actually authenticate — see README "Secrets" section.
const axios = require('axios');
const crypto = require('crypto');

const MERCHANT_ID = process.env.PHONEPE_MERCHANT_ID;
const SALT_KEY = process.env.PHONEPE_SALT_KEY;
const SALT_INDEX = process.env.PHONEPE_SALT_INDEX || '1';
const HOST = process.env.PHONEPE_HOST || 'https://api-preprod.phonepe.com/apis/pg-sandbox';

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

// X-VERIFY = SHA256(base64Payload + endpointPath + saltKey) + '###' + saltIndex
function buildChecksum(base64Payload, endpointPath) {
  return `${sha256Hex(base64Payload + endpointPath + SALT_KEY)}###${SALT_INDEX}`;
}

// The async S2S webhook signs just the base64 response body (no path suffix).
function buildCallbackChecksum(base64Payload) {
  return `${sha256Hex(base64Payload + SALT_KEY)}###${SALT_INDEX}`;
}

function verifyCallbackSignature(base64Payload, xVerifyHeader) {
  if (!xVerifyHeader) return false;
  return buildCallbackChecksum(base64Payload) === xVerifyHeader;
}

async function createOrder({ merchantTransactionId, amountRupees, userId, redirectUrl, callbackUrl }) {
  const payload = {
    merchantId: MERCHANT_ID,
    merchantTransactionId,
    merchantUserId: `U${userId}`,
    amount: Math.round(amountRupees * 100), // PhonePe expects paise
    redirectUrl,
    redirectMode: 'REDIRECT',
    callbackUrl,
    paymentInstrument: { type: 'PAY_PAGE' },
  };
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
  const endpointPath = '/pg/v1/pay';
  const xVerify = buildChecksum(base64Payload, endpointPath);

  const { data } = await axios.post(`${HOST}${endpointPath}`, { request: base64Payload }, {
    headers: { 'Content-Type': 'application/json', 'X-VERIFY': xVerify },
    timeout: 15000,
  });

  return { request: payload, response: data, redirectUrl: data?.data?.instrumentResponse?.redirectInfo?.url };
}

// Source of truth for payment state — never trust the browser redirect's query params alone.
async function checkStatus(merchantTransactionId) {
  const endpointPath = `/pg/v1/status/${MERCHANT_ID}/${merchantTransactionId}`;
  const xVerify = buildChecksum('', endpointPath);

  const { data } = await axios.get(`${HOST}${endpointPath}`, {
    headers: { 'Content-Type': 'application/json', 'X-VERIFY': xVerify, 'X-MERCHANT-ID': MERCHANT_ID },
    timeout: 15000,
  });

  const success = data?.code === 'PAYMENT_SUCCESS';
  return {
    response: data,
    success,
    state: data?.data?.state,
    phonepeTransactionId: data?.data?.transactionId,
    paymentInstrument: data?.data?.paymentInstrument?.type,
  };
}

module.exports = { buildChecksum, verifyCallbackSignature, createOrder, checkStatus, MERCHANT_ID };
