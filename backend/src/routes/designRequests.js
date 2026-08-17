const router = require('express').Router();
const ctrl = require('../controllers/designRequestController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/eligible-bookings', requireRole('admin'), ctrl.getEligibleBookings);
router.get('/admin', requireRole('admin'), ctrl.adminGetAll);
router.get('/mine', requireRole('designer'), ctrl.getMine);
router.get('/customer-mine', requireRole('customer'), ctrl.getForCustomer);

router.post('/', requireRole('admin'), ctrl.create);
router.get('/:id', ctrl.getOne);
router.post('/:id/assets', requireRole('admin', 'designer'), ctrl.upload.single('image'), ctrl.uploadAsset);
router.put('/:id/select-sample', requireRole('admin'), ctrl.selectSample);
router.put('/:id/customer-approve', requireRole('customer'), ctrl.customerApprove);
router.put('/:id/customer-reject', requireRole('customer'), ctrl.customerReject);
router.put('/:id/deploy', requireRole('admin'), ctrl.deploy);

module.exports = router;
