const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/bookingController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/mine', requireRole('customer'), ctrl.getMine);
router.get('/requests', requireRole('owner'), ctrl.getRequests);
router.get('/place/:place_id/calendar', ctrl.getPlaceCalendar);

router.post('/', requireRole('customer'), [
  body('place_id').isInt(),
  body('start_date').isISO8601(),
  body('end_date').isISO8601(),
], ctrl.create);

router.get('/:id', ctrl.getOne);
router.put('/:id/cancel', ctrl.cancel);
router.put('/:id/approve', requireRole('owner'), ctrl.approve);
router.put('/:id/reject', requireRole('owner'), ctrl.reject);

module.exports = router;
