const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/paymentController');
const { authenticate, requireRole } = require('../middleware/auth');

// Public — PhonePe's browser redirect and server-to-server webhook hit these directly,
// not our authenticated app, so they can't carry a JWT.
router.get('/redirect', ctrl.redirect);
router.post('/callback', ctrl.callback);

router.post('/initiate', authenticate, requireRole('customer'), [body('booking_id').isInt()], ctrl.initiate);
router.get('/:bookingId/status', authenticate, ctrl.getStatus);

module.exports = router;
