const router = require('express').Router();
const ctrl = require('../controllers/payoutController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/mine', requireRole('owner'), ctrl.getMine);
router.get('/admin', requireRole('admin'), ctrl.adminGetAll);
router.put('/:id/mark-paid', requireRole('admin'), ctrl.markPaid);

module.exports = router;
