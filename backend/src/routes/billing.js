const router = require('express').Router();
const ctrl = require('../controllers/billingController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/mine', requireRole('customer', 'owner'), ctrl.getMyInvoices);
router.get('/:id', ctrl.getOne);

module.exports = router;
